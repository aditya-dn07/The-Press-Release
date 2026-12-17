let links;
beforeAll(async () => { links = await import('../dist/releases/links.js'); });

it('combines publisher and headline without repeating the publisher or joining word', () => {
  expect(links.articleStem('Demo Newsroom (Test)', 'Test release: How a draft reaches the public newsroom'))
    .toBe('demo-newsroom-test-release-how-a-draft-reaches-the-public-newsroom');
  expect(links.articleStem('Kōwhai Press', 'Kōwhai Press opens in Tāmaki Makaurau'))
    .toBe('kowhai-press-opens-in-tamaki-makaurau');
  expect(links.articleStem('The Press', '')).toBe('the-press-untitled-release');
  expect(links.articleStem('a'.repeat(200), 'b'.repeat(150))).toHaveLength(112);
});

it('recognises automatically assigned draft names but leaves custom names alone', () => {
  expect(links.followsHeadline('Harbour', 'Briefing', 'harbour-briefing-2')).toBe(true);
  expect(links.followsHeadline('Harbour', 'Briefing', 'harbour-briefing-special')).toBe(false);
});

it('skips both current and former links when numbering duplicates', async () => {
  const tx = {
    $queryRaw: async () => [],
    release: {findMany: async () => [{slug:'harbour-briefing'}]},
    releaseSlugAlias: {findMany: async () => [{slug:'harbour-briefing-2',releaseId:'another'}]},
  };
  expect(await links.allocateSlug(tx, 'Harbour', 'Briefing')).toBe('harbour-briefing-3');
  for (const key of ['new','options','entitlements','samples','harbour-briefing-2',
    '7a475597-89e7-4c34-8aa6-b3dcf0e58f7d']) {
    await expect(links.allocateSlug(tx,'Harbour','Briefing',undefined,key)).rejects.toMatchObject({status:409});
  }
});
