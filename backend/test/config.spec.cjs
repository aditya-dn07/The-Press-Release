const valid = {
  REDIS_URL: 'redis://127.0.0.1:56379', NODE_ENV: 'test', PORT: '3100', DATABASE_URL: 'postgresql://localhost/test', FRONTEND_URL: 'http://localhost:3000',
};
let readConfig;
beforeAll(async () => { ({ readConfig } = await import('../dist/config.js')); });

it.each(Object.keys(valid))('requires %s', (key) => {
  const input = { ...valid };
  delete input[key];
  expect(() => readConfig(input)).toThrow(key);
});

it.each([
  ['REDIS_URL','https://localhost'], ['REDIS_URL','redis://example.invalid'], ['REDIS_URL','redis://localhost/4'],
  ['NODE_ENV', 'unknown'], ['PORT', '0'], ['PORT', '65536'], ['PORT', '1.5'],
  ['DATABASE_URL', 'https://localhost/db'], ['DATABASE_URL', 'postgresql://localhost'],
  ['FRONTEND_URL', '*'], ['FRONTEND_URL', 'https://*.example.org'],
  ['FRONTEND_URL', 'https://example.org/path'], ['FRONTEND_URL', 'https://example.org?x=1'],
  ['FRONTEND_URL', 'https://user@example.org'], ['FRONTEND_URL', 'https://x.test,https://y.test'],
])('rejects invalid %s (%s)', (key, value) => {
  expect(() => readConfig({ ...valid, [key]: value })).toThrow(key);
});

it('normalises the listener port and preserves one configured origin', () => {
  expect(readConfig(valid)).toMatchObject({ port: 3100, frontendUrl: valid.FRONTEND_URL });
});

it('allows only explicitly configured complete frontend origins',()=>{
  expect(readConfig({...valid,FRONTEND_ALLOWED_ORIGINS:'https://app.example.invalid, https://alias.example.invalid'}).frontendOrigins)
    .toEqual([valid.FRONTEND_URL,'https://app.example.invalid','https://alias.example.invalid']);
  for(const value of ['https://*.example.invalid','https://app.example.invalid/path','https://user@app.example.invalid','https://app.example.invalid,','null'])
    expect(()=>readConfig({...valid,FRONTEND_ALLOWED_ORIGINS:value})).toThrow('FRONTEND_ALLOWED_ORIGINS');
});
