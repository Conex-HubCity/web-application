CREATE TYPE "PreregistrationPaymentStatus" AS ENUM ('UNPAID', 'PAID');

ALTER TABLE "mentor_preregistrations"
  ADD COLUMN "payment_status" "PreregistrationPaymentStatus" NOT NULL DEFAULT 'UNPAID',
  ADD COLUMN "paid_at" TIMESTAMPTZ(3);

ALTER TABLE "mentor_preregistrations"
  ADD CONSTRAINT "mentor_preregistrations_payment_consistency"
  CHECK (("payment_status" = 'UNPAID' AND "paid_at" IS NULL)
      OR ("payment_status" = 'PAID' AND "paid_at" IS NOT NULL));

CREATE INDEX "mentor_preregistrations_payment_status_created_at_idx"
  ON "mentor_preregistrations"("payment_status", "created_at");
