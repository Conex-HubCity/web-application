-- CreateTable
CREATE TABLE "mentor_preregistrations" (
    "id" UUID NOT NULL,
    "submission_key" UUID NOT NULL,
    "first_name" VARCHAR(60) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "whatsapp" VARCHAR(30) NOT NULL,
    "country" VARCHAR(100) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "position" VARCHAR(150) NOT NULL,
    "organization" VARCHAR(150) NOT NULL,
    "professional_url" VARCHAR(500) NOT NULL,
    "professional_background" VARCHAR(1500) NOT NULL,
    "domains" TEXT[],
    "other_domain" VARCHAR(150) NOT NULL,
    "experience" VARCHAR(50) NOT NULL,
    "sectors" VARCHAR(250) NOT NULL,
    "mentoring_experience" VARCHAR(1000) NOT NULL,
    "motivation" VARCHAR(1200) NOT NULL,
    "monthly_availability" VARCHAR(50) NOT NULL,
    "languages" TEXT[],
    "other_languages" VARCHAR(150) NOT NULL,
    "comments" VARCHAR(1000) NOT NULL,
    "locale" VARCHAR(2) NOT NULL,
    "adult_confirmed_at" TIMESTAMPTZ(3) NOT NULL,
    "consented_at" TIMESTAMPTZ(3) NOT NULL,
    "consent_version" VARCHAR(30) NOT NULL,
    "privacy_policy_version" VARCHAR(30) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mentor_preregistrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mentor_preregistrations_submission_key_key" ON "mentor_preregistrations"("submission_key");

-- CreateIndex
CREATE INDEX "mentor_preregistrations_email_idx" ON "mentor_preregistrations"("email");

-- CreateIndex
CREATE INDEX "mentor_preregistrations_created_at_idx" ON "mentor_preregistrations"("created_at");
