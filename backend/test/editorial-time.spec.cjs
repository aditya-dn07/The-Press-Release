it('rejects Auckland spring gaps and resolves autumn overlap only with the matching explicit offset',async()=>{
  const {scheduleTime}=await import('../dist/editorial/contracts.js');
  const now=new Date('2027-01-01T00:00:00Z');
  expect(()=>scheduleTime('2027-09-26T02:30:00+12:00','Pacific/Auckland',now)).toThrow();
  expect(()=>scheduleTime('2027-09-26T02:30:00+13:00','Pacific/Auckland',now)).toThrow();
  expect(scheduleTime('2027-04-04T02:30:00+13:00','Pacific/Auckland',now).toISOString()).toBe('2027-04-03T13:30:00.000Z');
  expect(scheduleTime('2027-04-04T02:30:00+12:00','Pacific/Auckland',now).toISOString()).toBe('2027-04-03T14:30:00.000Z');
  for(const [at,zone] of [['2027-01-15T09:00:00','Pacific/Auckland'],['2027-01-15T09:00:00+12:00','Pacific/Auckland'],['2027-01-15T09:00:00+13:00','Unknown/Zone'],['2026-01-15T09:00:00+13:00','Pacific/Auckland'],['2027-02-30T09:00:00+13:00','Pacific/Auckland']])expect(()=>scheduleTime(at,zone,now)).toThrow();
});
