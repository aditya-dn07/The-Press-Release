import { Injectable } from '@nestjs/common';

export type Purpose = 'verify_email' | 'reset_password';
export type MailPurpose = Purpose | 'contributor_invite' | 'staff_invite';
export type AuthMessage = { to: string; purpose: MailPurpose; url: string };

export abstract class MailPort {
  abstract send(message: AuthMessage): void;
}

@Injectable()
export class TestMailbox extends MailPort {
  private readonly messages: AuthMessage[] = [];

  send(message: AuthMessage) {
    if (this.messages.length >= 256) this.messages.shift();
    this.messages.push(message);
  }

  // Local test consumers only. No HTTP route exposes the mailbox.
  take(to: string, purpose: MailPurpose) {
    const index = this.messages.findIndex(m => m.to === to && m.purpose === purpose);
    if (index >= 0) return this.messages.splice(index, 1)[0];
  }
}
