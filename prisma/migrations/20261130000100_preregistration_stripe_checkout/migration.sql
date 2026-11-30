ALTER TABLE "mentor_preregistrations"
  ADD COLUMN "refunded_at" TIMESTAMPTZ(3),
  ADD COLUMN "livemode" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "stripe_session_id" VARCHAR(255),
  ADD COLUMN "stripe_payment_intent_id" VARCHAR(255);

ALTER TABLE "mentor_preregistrations"
  ADD CONSTRAINT "mentor_preregistrations_refund_consistency"
  CHECK ("refunded_at" IS NULL OR ("payment_status" = 'UNPAID' AND "paid_at" IS NULL));

CREATE UNIQUE INDEX "mentor_preregistrations_stripe_session_id_key"
  ON "mentor_preregistrations"("stripe_session_id");
CREATE UNIQUE INDEX "mentor_preregistrations_stripe_payment_intent_id_key"
  ON "mentor_preregistrations"("stripe_payment_intent_id");

CREATE TABLE "preregistration_stripe_events" (
  "id" VARCHAR(255) NOT NULL,
  "type" VARCHAR(100) NOT NULL,
  "preregistration_id" UUID NOT NULL,
  "processed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "preregistration_stripe_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "preregistration_stripe_events_preregistration_id_fkey"
    FOREIGN KEY ("preregistration_id") REFERENCES "mentor_preregistrations"("id")
    ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX "preregistration_stripe_events_preregistration_id_idx"
  ON "preregistration_stripe_events"("preregistration_id");
