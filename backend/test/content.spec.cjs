let content;
beforeAll(async()=>{content=await import('../dist/editorial/content.js');});
it('rejects arbitrary page keys, unsafe links, invalid plan limits and unknown overrides',()=>{
  expect(content.pageKey.safeParse('draft-terms').success).toBe(false);
  const fields={name:'Press',logo:'/assets/a.png',favicon:'/assets/b.ico',og:'',description:'Releases',contact:'',banner:'',index:true,sitemap:true,social:[],footer:[]};
  expect(content.settings.safeParse(fields).success).toBe(true);
  for(const href of ['//evil.test','javascript:bad','https://password@evil.test'])expect(content.settings.safeParse({...fields,social:[{label:'Example',href}]}).success).toBe(false);
  for(const overrides of [{members:0},{storageMb:-1},{priceCents:0}])expect(content.packageAction.safeParse({action:'assign',id:'23456789-1234-4123-8123-123456789012',organisationId:'23456789-1234-4123-8123-123456789012',overrides}).success).toBe(false);
});
