// Email: what the org does with a single email, and the body it renders from a stored template.

export { type Email, MAX_EMAIL_INVOCATIONS, reserveEmailCapacity, sendEmail } from './send-email.ts';
export type { EmailError } from './email-error.ts';
export type { EmailFile } from './file-attachments.ts';
export { orgWideIdOf } from './email-activity.ts';
export { logEmail } from './log-email.ts';
export { renderStoredTemplate } from './stored-template.ts';
