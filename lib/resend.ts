// Resend email client
// SERVER ONLY — RESEND_API_KEY must never reach the browser. Import this from
// Route Handlers, Server Actions, or server-side jobs that send email.
import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);
