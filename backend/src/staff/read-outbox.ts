import 'dotenv/config';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { outboxDirectory } from '../auth/local-outbox.js';

if (!['development', 'test'].includes(process.env.NODE_ENV ?? '')) throw new Error('Local outbox disabled');
const [id] = process.argv.slice(2);
if (id && !/^[a-f0-9-]{36}$/.test(id)) throw new Error('Expected a message UUID');
const files = existsSync(outboxDirectory) ? readdirSync(outboxDirectory) : [];
for (const file of files.filter(name => /^[a-f0-9-]{36}\.json$/.test(name))) {
  if (id && file !== id + '.json') continue;
  const message = JSON.parse(readFileSync(join(outboxDirectory, file), 'utf8'));
  console.log(id ? (['contact','client_notification'].includes(message.purpose) ? JSON.stringify(message, null, 2) : message.url) : [file.slice(0, -5), message.createdAt, message.purpose, message.to].join(' '));
}
