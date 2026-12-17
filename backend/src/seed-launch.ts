import "dotenv/config";
import { PrismaClient } from "./generated/prisma/client.js";
import { localSeedUrl } from "./seed-environment.js";
import { createAdapter } from "./prisma.service.js";
import { ensureLaunch } from "./releases/entitlements.js";
const db = new PrismaClient({ adapter: createAdapter(localSeedUrl()) });
try {
  // Local draft only. Never replace site copy or publish seed material.
  await db.$transaction(async tx=>{
    const key='draft-how-it-works';
    const author=await tx.authUser.findUnique({where:{email:"demo-contributor@example.invalid"},select:{id:true}});
    if(!author)return;
    const data={key,revision:1,updatedBy:author.id,
      body:JSON.stringify({title:'Every announcement starts a conversation.',intro:'Discover the news. Prepare your story. Give it a place to be found.',body:'Browse the latest releases or explore announcements by industry and location.',groups:[]})};
    if((await tx.editorialDocument.createMany({data:[data],skipDuplicates:true})).count)
      await tx.editorialDocumentRevision.create({data});
  });
  for (const org of await db.organisation.findMany({ select: { id: true } }))
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM organisation WHERE id=${org.id}::uuid FOR UPDATE`;
      await ensureLaunch(tx, org.id);
    });
} finally {
  await db.$disconnect();
}
