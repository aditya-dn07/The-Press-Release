import { MailDeliveryError, MailPort, type MailMessage } from './mail.js';
import { mailContent } from './mail-content.js';

/** The provider is fixed: credentials and message bodies never enter logs or errors. */
export class ResendMail extends MailPort {
  constructor(private readonly apiKey: string, private readonly from: string) { super(); }

  async send(message: MailMessage) {
    const content = mailContent(message);
    const payload = { from: this.from, to: [message.to], subject: content.subject,
      ...(content.text ? { text: content.text } : {}), ...(content.html ? { html: content.html } : {}),
      ...(content.replyTo ? { reply_to: content.replyTo } : {}) };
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
