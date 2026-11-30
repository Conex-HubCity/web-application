import "server-only";
import type Stripe from "stripe";
import type { MentorPreregistration, PrismaClient } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { localizePath, type Locale } from "@/lib/i18n/config";
import {
  CONTRIBUTION_AMOUNT,
  CONTRIBUTION_CURRENCY,
  PaymentError,
  stripeClient,
  stripeConfig,
  stripeLiveMode,
} from "@/lib/payments/config";

const PURPOSE = "mentor_preregistration";

export interface PreregistrationPaymentGateway {
  createSession(
    params: Stripe.Checkout.SessionCreateParams,
    key: string,
  ): Promise<Stripe.Checkout.Session>;
  retrieveSession(id: string): Promise<Stripe.Checkout.Session>;
  retrievePaymentIntent(id: string): Promise<Stripe.PaymentIntent>;
}

export function createMentorPreregistrationPaymentService(
  db: PrismaClient = getDb(),
  options: {
    gateway?: PreregistrationPaymentGateway;
    env?: Partial<NodeJS.ProcessEnv>;
  } = {},
) {
  const env = options.env ?? process.env;

  function gateway(): PreregistrationPaymentGateway {
    if (options.gateway) return options.gateway;
    const client = stripeClient(env);
    return {
      createSession: (params, key) =>
        client.checkout.sessions.create(params, { idempotencyKey: key }),
      retrieveSession: (id) => client.checkout.sessions.retrieve(id),
      retrievePaymentIntent: (id) => client.paymentIntents.retrieve(id),
    };
  }

  function validSession(preregistration: MentorPreregistration, session: Stripe.Checkout.Session) {
    if (
      session.mode !== "payment" ||
      session.livemode !== stripeLiveMode(env) ||
      session.amount_total !== CONTRIBUTION_AMOUNT ||
      session.currency !== CONTRIBUTION_CURRENCY ||
      session.client_reference_id !== preregistration.id ||
      session.metadata?.preregistrationId !== preregistration.id ||
      session.metadata?.purpose !== PURPOSE ||
      (preregistration.stripeSessionId && preregistration.stripeSessionId !== session.id)
    )
      throw new PaymentError("Le paiement n’a pas pu être vérifié.");
  }

  async function synchronize(
    session: Stripe.Checkout.Session,
    event?: { id: string; type: string },
  ) {
    const id = session.metadata?.preregistrationId;
    if (!id || !/^[a-f0-9-]{36}$/i.test(id)) return;
    const preregistration = await db.mentorPreregistration.findUnique({ where: { id } });
    if (!preregistration) return;
    validSession(preregistration, session);
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM mentor_preregistrations WHERE id = ${id}::uuid FOR UPDATE`;
      if (event && (await tx.preregistrationStripeEvent.findUnique({ where: { id: event.id } })))
        return;
      const current = await tx.mentorPreregistration.findUniqueOrThrow({ where: { id } });
      validSession(current, session);
      const intent =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;
      if (session.payment_status === "paid" && !intent)
        throw new PaymentError("Le paiement n’a pas pu être vérifié.");
      await tx.mentorPreregistration.update({
        where: { id },
        data: {
          livemode: stripeLiveMode(env),
          stripeSessionId: session.id,
          ...(intent ? { stripePaymentIntentId: intent } : {}),
          ...(session.payment_status === "paid" && !current.refundedAt
            ? { paymentStatus: "PAID", paidAt: current.paidAt ?? new Date() }
            : {}),
        },
      });
      if (event)
        await tx.preregistrationStripeEvent.create({
          data: { ...event, preregistrationId: id },
        });
    });
  }

  const service = {
    async checkout(preregistrationId: string, locale: Locale): Promise<string | null> {
      const config = stripeConfig(env);
      if (locale !== "fr" && locale !== "en") throw new PaymentError("Demande invalide.");
      const preregistration = await db.mentorPreregistration.findUnique({
        where: { id: preregistrationId },
      });
      if (!preregistration) throw new PaymentError("Demande invalide.");
      if (preregistration.paymentStatus === "PAID" && !preregistration.refundedAt) return null;
      if (preregistration.refundedAt)
        throw new PaymentError("Contactez l’équipe CNX pour reprendre ce paiement.");
      const metadata = { preregistrationId, purpose: PURPOSE };
      const api = gateway();
      const session = preregistration.stripeSessionId
        ? await api.retrieveSession(preregistration.stripeSessionId)
        : await api.createSession(
            {
              mode: "payment",
              allowed_payment_method_types: ["card"],
              ui_mode: "hosted_page",
              adaptive_pricing: { enabled: false },
              customer_email: preregistration.email,
              client_reference_id: preregistrationId,
              locale,
              metadata,
              payment_intent_data: { metadata },
              line_items: [
                {
                  quantity: 1,
                  price_data: {
                    currency: CONTRIBUTION_CURRENCY,
                    unit_amount: CONTRIBUTION_AMOUNT,
                    product_data: {
                      name:
                        locale === "en"
                          ? "CNX mentor preregistration contribution"
                          : "Contribution de préinscription Mentor CNX",
                    },
                  },
                },
              ],
              success_url:
                config.origin +
                localizePath("/preinscription/mentor/retour", locale) +
                "?session_id={CHECKOUT_SESSION_ID}",
              cancel_url:
                config.origin + localizePath("/preinscription/mentor", locale) + "?cancelled=1",
            },
            `cnx-mentor-preregistration-${preregistrationId}`,
          );
      validSession(preregistration, session);
      await synchronize(session);
      if (session.payment_status === "paid") return null;
      if (session.status !== "open" || !session.url)
        throw new PaymentError("Contactez l’équipe CNX pour reprendre ce paiement.");
      const url = new URL(session.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com")
        throw new PaymentError("Le paiement n’a pas pu être vérifié.");
      return session.url;
    },

    async reconcile(sessionId: string) {
      const preregistration = await db.mentorPreregistration.findFirst({
        where: { stripeSessionId: sessionId, livemode: stripeLiveMode(env) },
      });
      if (!preregistration) throw new PaymentError("Le paiement n’a pas pu être vérifié.");
      await synchronize(await gateway().retrieveSession(sessionId));
      const current = await db.mentorPreregistration.findUniqueOrThrow({
        where: { id: preregistration.id },
        select: { paymentStatus: true, refundedAt: true },
      });
      return current.paymentStatus === "PAID" && !current.refundedAt;
    },

    async handleEvent(event: Stripe.Event) {
      if (
        ![
          "checkout.session.completed",
          "checkout.session.async_payment_succeeded",
          "checkout.session.async_payment_failed",
          "checkout.session.expired",
          "charge.refunded",
        ].includes(event.type)
      )
        return;
      if (event.livemode !== stripeLiveMode(env)) throw new PaymentError("Mode Stripe incorrect.");
      if (await db.preregistrationStripeEvent.findUnique({ where: { id: event.id } })) return;
      if (
        [
          "checkout.session.completed",
          "checkout.session.async_payment_succeeded",
          "checkout.session.async_payment_failed",
          "checkout.session.expired",
        ].includes(event.type)
      ) {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.metadata?.purpose !== PURPOSE) return;
        await synchronize(await gateway().retrieveSession(session.id), {
          id: event.id,
          type: event.type,
        });
        return;
      }
      if (event.type !== "charge.refunded") return;
      const charge = event.data.object as Stripe.Charge;
      const intentId =
        typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;
      if (!intentId) return;
      const intent = await gateway().retrievePaymentIntent(intentId);
      const preregistrationId = intent.metadata?.preregistrationId;
      if (intent.metadata?.purpose !== PURPOSE || !preregistrationId) return;
      const preregistration = await db.mentorPreregistration.findUnique({
        where: { id: preregistrationId },
      });
      if (!preregistration) return;
      if (
        intent.id !== intentId ||
        intent.amount !== CONTRIBUTION_AMOUNT ||
        intent.currency !== CONTRIBUTION_CURRENCY ||
        intent.livemode !== preregistration.livemode ||
        charge.livemode !== preregistration.livemode ||
        charge.currency !== CONTRIBUTION_CURRENCY ||
        charge.amount !== CONTRIBUTION_AMOUNT ||
        charge.amount_refunded < 0 ||
        charge.amount_refunded > CONTRIBUTION_AMOUNT
      )
        throw new PaymentError("Le paiement n’a pas pu être vérifié.");
      await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM mentor_preregistrations WHERE id = ${preregistrationId}::uuid FOR UPDATE`;
        if (await tx.preregistrationStripeEvent.findUnique({ where: { id: event.id } })) return;
        if (charge.amount_refunded === CONTRIBUTION_AMOUNT)
          await tx.mentorPreregistration.update({
            where: { id: preregistrationId },
            data: { paymentStatus: "UNPAID", paidAt: null, refundedAt: new Date() },
          });
        await tx.preregistrationStripeEvent.create({
          data: { id: event.id, type: event.type, preregistrationId },
        });
      });
    },
  };

  return service;
}
