export function localSeedUrl() {
  const url = URL.parse(process.env.DATABASE_URL ?? '');
  if (!['development', 'test'].includes(process.env.NODE_ENV ?? '') || !url ||
      !['postgres:', 'postgresql:'].includes(url.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error('Seeding requires a local development or test database');
  }
  return url.href;
}
