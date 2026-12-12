import { createRequire } from 'node:module';
createRequire(import.meta.url)('../../scripts/privacy-log.cjs').install();
import { createApplication } from './application.js';
import { readConfig } from './config.js';

async function bootstrap() {
  const app = await createApplication();
  const { port, nodeEnv } = readConfig(process.env);
  await app.listen(port, nodeEnv === 'production' ? '0.0.0.0' : '127.0.0.1');
}

void bootstrap();
