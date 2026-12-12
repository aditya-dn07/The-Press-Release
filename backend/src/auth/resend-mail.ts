import { MailDeliveryError, MailPort, type MailMessage } from './mail.js';

/** The provider is fixed: credentials and message bodies never enter logs or errors. */
export class ResendMail extends MailPort {
  constructor(private readonly apiKey: string, private readonly from: string) { super(); }

  async send(message: MailMessage) {
    const payload: Record<string, unknown> = { from: this.from, to: [message.to] };
    if (message.purpose === 'contact') {
      Object.assign(payload, { subject: 'The Press Release contact enquiry', reply_to: message.email,
        text: 'From: ' + message.name + '\nEmail: ' + message.email + '\n\n' + message.body });
    } else if (message.purpose === 'client_notification') {
      Object.assign(payload, { subject: message.subject, html: message.html });
    } else {
      const subjects = { verify_email: 'Verify your email', reset_password: 'Reset your password',
        contributor_invite: 'Your Publisher invitation', staff_invite: 'Your staff invitation' };
      Object.assign(payload, { subject: 'The Press Release: ' + subjects[message.purpose],
        text: subjects[message.purpose] + '\n\n' + message.url + '\n\nIf you did not request this, ignore this email.' });
    }
    try {
      const response = await fetch('https://api.resend.com/emails', { method: 'POST',
        headers: { Authorization: 'Bearer ' + this.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), redirect: 'error', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const body: unknown = await response.json();
      if (!body || typeof body !== 'object' || !('id' in body) || typeof body.id !== 'string' || !body.id)
        throw new Error();
    } catch {
      throw new MailDeliveryError();
    }
  }
}
