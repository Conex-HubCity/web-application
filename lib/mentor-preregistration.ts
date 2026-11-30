import "server-only";
import { createHash } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy-policy";
import {
  MENTOR_PREREGISTRATION_CONSENT_VERSION,
  PreregistrationError,
  validateMentorPreregistration,
} from "@/lib/mentor-preregistration-policy";

export function createMentorPreregistrationService(db: PrismaClient) {
  return {
    async register(input: unknown, submissionKey: string) {
      const data = validateMentorPreregistration(input);
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          submissionKey,
        )
      ) {
        throw new PreregistrationError("Vérifiez les champs du formulaire.");
      }
      // A retry never overwrites an existing profile or reveals its contents.
      const existing = await db.mentorPreregistration.findUnique({
        where: { submissionKey },
        select: { id: true, email: true, locale: true, paymentStatus: true },
      });
      if (existing) return existing;
      const key = createHash("sha256").update(`mentor-preregistration:${data.email}`).digest("hex");
      const [throttle] = await db.$queryRaw<{ attempts: number }[]>`
        INSERT INTO auth_throttles (key, attempts, window_start)
        VALUES (${key}, 1, CURRENT_TIMESTAMP)
        ON CONFLICT (key) DO UPDATE SET
          attempts = CASE WHEN auth_throttles.window_start < CURRENT_TIMESTAMP - INTERVAL '15 minutes'
            THEN 1 ELSE auth_throttles.attempts + 1 END,
          window_start = CASE WHEN auth_throttles.window_start < CURRENT_TIMESTAMP - INTERVAL '15 minutes'
            THEN CURRENT_TIMESTAMP ELSE auth_throttles.window_start END
        RETURNING attempts
      `;
      if (throttle.attempts > 5)
        throw new PreregistrationError("Trop de tentatives. Réessayez dans 15 minutes.", 429);
      return db.mentorPreregistration.upsert({
        where: { submissionKey },
        update: {},
        create: {
          ...data,
          submissionKey,
          paymentStatus: "UNPAID",
          adultConfirmedAt: new Date(),
          consentedAt: new Date(),
          consentVersion: MENTOR_PREREGISTRATION_CONSENT_VERSION,
          privacyPolicyVersion: PRIVACY_POLICY_VERSION,
        },
        select: { id: true, email: true, locale: true, paymentStatus: true },
      });
    },
  };
}
