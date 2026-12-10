import 'dotenv/config';
import { userInfo } from 'node:os';
import { z } from 'zod';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { StaffService } from './staff.service.js';

async function main() {
  const url = URL.parse(process.env.DATABASE_URL ?? '');
  if (!['development', 'test'].includes(process.env.NODE_ENV ?? '') || !url ||
      !['postgres:', 'postgresql:'].includes(url.protocol) || !['127.0.0.1','localhost','[::1]'].includes(url.hostname) ||
      process.env.MAIL_TRANSPORT !== 'local-outbox') throw Error('Local operator mode required');
  const args = z.tuple([z.uuid(), z.string().trim().min(1).max(150), z.string().trim().min(1).max(1000)]).parse(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
  try { await app.get(StaffService).breakGlass(args[0], userInfo().username + ' / ' + args[1], args[2]); } finally { await app.close(); }
  console.info('Recovery recorded. Retrieve the recipient link from the local operator outbox.');
}

main().catch(() => { console.error('Recovery refused. Check local mode, last Administrator, operator, reason and audit availability.'); process.exitCode = 1; });
