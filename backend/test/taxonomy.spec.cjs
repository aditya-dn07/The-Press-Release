test('term inputs reject unsafe slugs, arbitrary icons and mixed operations', async()=>{
  const {termInput,operation}=await import('../dist/editorial/taxonomy.js');
  const valid={kind:'topic',name:'Food',slug:'food'};
  expect(termInput.safeParse(valid).success).toBe(true);
  for(const data of [{slug:'../food'},{icon:'https://outside.invalid'},{active:'true'},{regionId:require('node:crypto').randomUUID()}])
    expect(termInput.safeParse({...valid,...data}).success).toBe(false);
  expect(operation.safeParse({...valid,action:'merge'}).success).toBe(false);
});
