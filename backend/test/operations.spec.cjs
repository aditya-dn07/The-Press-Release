let ops;
beforeAll(async()=>{ops=await import('../dist/editorial/operations.js');});
it('refuses unbounded or malformed administrative filters and unaudited subscriber access',()=>{
  for(const q of [{page:0},{from:'2026-06-10',to:'2026-05-01'},{actor:'me'},{action:'%'},{token:'test'}])
    expect(ops.auditQuery.safeParse(q).success).toBe(false);
  expect(ops.audienceQuery.safeParse({page:1,export:true}).success).toBe(false);
  expect(ops.mailQuery.safeParse({reason:'Local support issue',change:{id:'../outbox',status:'new'}}).success).toBe(false);
});
