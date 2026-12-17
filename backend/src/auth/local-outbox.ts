import { mkdirSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MailPort, type MailMessage } from './mail.js';

export const outboxDirectory = fileURLToPath(new URL('../../.local/outbox/', import.meta.url));

export class LocalOutbox extends MailPort {
  constructor(private readonly directory = (['test','development'].includes(process.env.NODE_ENV??'') && process.env.TEST_OUTBOX_DIRECTORY) || outboxDirectory) {
    super();
    if (!['development', 'test'].includes(process.env.NODE_ENV ?? '')) throw new Error('Local outbox disabled');
  }

  send(message: MailMessage) {
    mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    const path = join(this.directory, (message.purpose==='contact'?'contact-':'')+randomUUID());
    writeFileSync(path + '.tmp', JSON.stringify({ ...message, createdAt: new Date() }), { flag: 'wx', mode: 0o600 });
    try {
      renameSync(path + '.tmp', path + '.json');
    } finally {
      rmSync(path + '.tmp', { force: true });
    }
  }
}
