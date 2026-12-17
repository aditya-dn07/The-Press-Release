test('review queue only accepts known sort columns and directions', async () => {
  const {queueInput}=await import('../dist/editorial/contracts.js');
  expect(queueInput.parse({})).toMatchObject({sort:'updatedAt',direction:'desc'});
  expect(queueInput.parse({sort:'title',direction:'asc'}).sort).toBe('title');
  for(const query of [{sort:'email'}, {direction:'up'}, {page:-1}, {userId:'other'}])
    expect(queueInput.safeParse(query).success).toBe(false);
});
