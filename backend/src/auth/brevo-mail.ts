import { MailDeliveryError, MailPort, type MailMessage } from './mail.js';
import { mailContent } from './mail-content.js';

/** A verified sender can use Brevo's temporary sender domain without site DNS access. */
export class BrevoMail extends MailPort {
  constructor(private readonly apiKey: string, private readonly from: string) { super(); }

  async send(message: MailMessage) {
    const content = mailContent(message);
    const escape = (value: string) => value.replace(/[&<>"']/g, character =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
    const html = content.html ?? '<div style="font-family:Arial,sans-serif;color:#07142e;line-height:1.7">' +
      '<h1 style="font-size:22px">' + escape(content.subject) + '</h1><p>' + escape(content.text ?? '').replaceAll('\n', '<br>') + '</p>' +
      ('url' in message ? '<p><a style="color:#0051df" href="' + escape(message.url) + '">Continue securely</a></p>' : '') + '</div>';
    const payload = { sender: { email: this.from, name: 'The Press Release' }, to: [{ email: message.to }],
      subject: content.subject, ...(content.text ? { textContent: content.text } : {}),
      htmlContent: html,
      replyTo: { email: content.replyTo ?? this.from } };
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST',
        headers: { 'api-key': this.apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        redirect: 'error', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const body: unknown = await response.json();
      if (!body || typeof body !== 'object' || !('messageId' in body) || typeof body.messageId !== 'string' || !body.messageId)
        throw new Error();
    } catch { throw new MailDeliveryError(); }
  }
}
