let allows;
beforeAll(async () => ({ allowsClientRelease: allows } = await import('../dist/organisations/release-policy.js')));
it.each(['release.create','release.edit','release.preview'])('allows pending private %s', action => {
  for (const role of ['client_owner','client_contributor']) for(const state of ['unverified','pending_verification','denied'])expect(allows(role, action, state)).toBe(true);
});
it.each(['release.submit','release.resubmit'])('denies pending %s even with a member grant', action => {
  expect(allows('client_owner', action, 'pending_verification', true)).toBe(false);
  expect(allows('client_contributor', action, 'pending_verification', true)).toBe(false);
  expect(allows('client_contributor', action, 'verified')).toBe(false);
  expect(allows('client_contributor', action, 'verified', true)).toBe(false);
  expect(allows('client_owner', action, 'verified')).toBe(true);
});
it('fails closed for suspended, unknown verification status and non-client role', () => {
  for (const state of ['suspended','unknown']) expect(allows('client_owner','release.create',state)).toBe(false);
  expect(allows('administrator','release.submit','verified')).toBe(false);
});
