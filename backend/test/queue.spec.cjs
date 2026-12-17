test('review queue only accepts known sort columns and directions', async () => {
  const {queueInput}=await import('../dist/editorial/contracts.js');
  expect(queueInput.parse({})).toMatchObject({sort:'updatedAt',direction:'desc'});
  expect(queueInput.parse({sort:'title',direction:'asc'}).sort).toBe('title');
  for(const query of [{sort:'email'}, {direction:'up'}, {page:-1}, {userId:'other'}])
    expect(queueInput.safeParse(query).success).toBe(false);
});

test('curation rejects duplicate sections and inverted windows',async()=>{
  const {featureInput,homeInput}=await import('../dist/editorial/contracts.js');
  expect(homeInput.safeParse({sections:['recent','recent']}).success).toBe(false);
  expect(featureInput.safeParse({featured:true,reason:'Curation test',featureStart:'2027-01-02T00:00:00Z',featureEnd:'2027-01-01T00:00:00Z'}).success).toBe(false);
});
