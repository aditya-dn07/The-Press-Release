import { createApplication } from './application.js';
import { readConfig } from './config.js';

async function bootstrap() {
  const app = await createApplication();
  await app.listen(readConfig(process.env).port, '0.0.0.0');
}

void bootstrap();
