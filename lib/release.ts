import "server-only";
/** Public founder signup is controlled independently of the implemented dashboards. */
export function isFounderRegistrationEnabled(value = process.env.FOUNDER_REGISTRATION_ENABLED) {
  return value === "true";
}

/** Public mentor signup is closed unless explicitly enabled at runtime. */
export function isMentorRegistrationEnabled(value = process.env.MENTOR_REGISTRATION_ENABLED) {
  return value === "true";
}
