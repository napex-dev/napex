// Email: what the org does with a single email, and the body it renders from a stored template.

export { type Email, type EmailError, MAX_EMAIL_INVOCATIONS, reserveEmailCapacity, sendEmail } from './send-email.ts';
export { renderStoredTemplate } from './stored-template.ts';
