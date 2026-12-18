export function retryAfterMs(value: string | null, now = Date.now()): number | undefined {
  if (!value) return;
  const delay = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  if (Number.isFinite(delay)) return Math.max(0, delay);
}

export function rateLimitMessage(delay?: number) {
  if (!delay) return 'Too many requests. Wait a moment, then try again.';
  const seconds = Math.ceil(delay / 1000);
  return `Too many requests. Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`;
}
