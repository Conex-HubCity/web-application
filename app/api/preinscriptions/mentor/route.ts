import { getDb } from "@/lib/db";
import { hasAllowedRequestOrigin } from "@/lib/request-origin";
import { createMentorPreregistrationService } from "@/lib/mentor-preregistration";
import { createMentorPreregistrationPaymentService } from "@/lib/mentor-preregistration-payment";
import { PreregistrationError } from "@/lib/mentor-preregistration-policy";
import { PaymentError } from "@/lib/payments/config";

const MAX_BYTES = 32 * 1024;

export async function POST(request: Request) {
  const respond = (body: object, status: number) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  if (!hasAllowedRequestOrigin(request)) return respond({ error: "Requête non autorisée." }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return respond({ error: "Format de requête invalide." }, 415);
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    return respond({ error: "Formulaire trop volumineux." }, 413);
  const reader = request.body?.getReader();
  if (!reader) return respond({ error: "Vérifiez les champs du formulaire." }, 400);
  let input: unknown;
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return respond({ error: "Formulaire trop volumineux." }, 413);
      }
      chunks.push(value);
    }
    input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return respond({ error: "Vérifiez les champs du formulaire." }, 400);
  } finally {
    reader.releaseLock();
  }
  try {
    const db = getDb();
    const preregistration = await createMentorPreregistrationService(db).register(
      input,
      request.headers.get("Idempotency-Key") ?? "",
    );
    const checkoutUrl = await createMentorPreregistrationPaymentService(db).checkout(
      preregistration.id,
      preregistration.locale === "en" ? "en" : "fr",
    );
    return respond({ saved: true, checkoutUrl }, 201);
  } catch (error) {
    if (error instanceof PreregistrationError)
      return respond({ error: error.message }, error.status);
    if (error instanceof PaymentError) return respond({ error: error.message }, 503);
    return respond({ error: "L’enregistrement a échoué. Réessayez dans un instant." }, 503);
  }
}
