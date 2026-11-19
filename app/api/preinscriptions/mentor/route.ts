import { getDb } from "@/lib/db";
import { hasAllowedRequestOrigin } from "@/lib/request-origin";
import { createMentorPreregistrationService } from "@/lib/mentor-preregistration";
import { PreregistrationError } from "@/lib/mentor-preregistration-policy";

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
    await createMentorPreregistrationService(getDb()).register(
      input,
      request.headers.get("Idempotency-Key") ?? "",
    );
    return respond({ saved: true }, 201);
  } catch (error) {
    if (error instanceof PreregistrationError)
      return respond({ error: error.message }, error.status);
    return respond({ error: "L’enregistrement a échoué. Réessayez dans un instant." }, 503);
  }
}
