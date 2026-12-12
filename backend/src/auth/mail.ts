import { Injectable, ServiceUnavailableException } from '@nestjs/common';

export type Purpose = 'verify_email' | 'reset_password';
export type MailPurpose = Purpose | 'contributor_invite' | 'staff_invite';
export type AuthMessage = { to: string; purpose: MailPurpose; url: string };

export type ContactMessage = {to:string; purpose:'contact'; name:string; email:string; body:string};
export type ClientMessage={to:string;purpose:'client_notification';subject:string;html:string};
export type MailMessage = AuthMessage | ContactMessage | ClientMessage;
export class MailDeliveryError extends Error {
  constructor() { super('Mail delivery unavailable'); }
}
export abstract class MailPort {
  abstract send(message: MailMessage): void | Promise<void>;
}

/** Explicitly unavailable: never stores, logs or pretends to deliver a message. */
export class DisabledMail extends MailPort {
  send() { throw new ServiceUnavailableException(); }
}

@Injectable()
export class TestMailbox extends MailPort {
  private readonly messages: MailMessage[] = [];

  send(message: MailMessage) {
    if (this.messages.length >= 256) this.messages.shift();
    this.messages.push(message);
  }

  // Local test consumers only. No HTTP route exposes the mailbox.
  take(to: string, purpose: MailMessage['purpose']) {
    const index = this.messages.findIndex(m => m.to === to && m.purpose === purpose);
    if (index >= 0) return this.messages.splice(index, 1)[0];
  }
}
