let clientAllows, staffAllows, hasRecentMfa;
beforeAll(async () => ({ clientAllows, staffAllows, hasRecentMfa } = await import('../dist/permissions/catalogue.js')));

it.each(['publisher.manage', 'article.manage'])('only administrators have cross-publisher permission %s', key => {
  expect(staffAllows('administrator', key)).toBe(true);
  for (const role of ['editor', 'support', 'finance']) expect(staffAllows(role, key)).toBe(false);
  for (const role of ['client_owner', 'client_contributor']) expect(clientAllows(role, key)).toBe(false);
});

it.each(['administrator', 'editor'])('%s grants no private Reader or global-role capability', role => {
  for (const key of ['bookmark.read', 'bookmark.write', 'history.read', 'history.write', 'reader.profile',
    'staff.grant', 'staff.revoke', 'account.recover', 'unknown.permission']) expect(staffAllows(role, key)).toBe(false);
});
it.each(['billing.read', 'billing.edit', 'org.invite', 'org.verify', 'staff.grant', 'release.submit'])('Contributor is denied %s', key => {
  expect(clientAllows('client_contributor', key)).toBe(false);
});
it.each(['release.create', 'release.edit', 'release.preview', 'media.upload', 'receipt.read'])('Contributor can %s within its separately checked scope', key => {
  expect(clientAllows('client_contributor', key)).toBe(true);
});
it('does not treat historical Contributor flags as submission authority', () => {
  expect(clientAllows('client_contributor', 'release.submit', true)).toBe(false);
  expect(clientAllows('client_contributor', 'release.resubmit', true)).toBe(false);
  expect(clientAllows('client_contributor', 'org.invite', true)).toBe(false);
  expect(clientAllows('unknown', 'release.submit', true)).toBe(false);
  expect(staffAllows('constructor', 'org.verify')).toBe(false);
});
it('needs a caller-supplied recent-MFA window and rejects absent or future assurance', () => {
  const now = new Date();
  expect(hasRecentMfa(new Date(now-100), now, 200)).toBe(true);
  expect(hasRecentMfa(new Date(now-300), now, 200)).toBe(false);
  expect(hasRecentMfa(null, now, 200)).toBe(false);
  expect(hasRecentMfa(new Date(+now+1), now, 200)).toBe(false);
  expect(hasRecentMfa(now, now, 0)).toBe(false);
});
