import 'dotenv/config';
import { PrismaClient } from './generated/prisma/client.js';
import type { ReleaseStatus } from './generated/prisma/client.js';
import { createAdapter } from './prisma.service.js';
import { localSeedUrl } from './seed-environment.js';

const db = new PrismaClient({ adapter: createAdapter(localSeedUrl()) });
const hidden: ReleaseStatus[] = ['Draft','Submitted','InReview','ChangesRequested','Resubmitted','Approved','Scheduled','Rejected','Withdrawn'];
const industries = ['agriculture','technology','tourism','manufacturing'];
const cities = ['hamilton','auckland','christchurch','wellington','dunedin'];
const projects = ['Workshop programme','Research open day','Community briefing','Field notes','Design exhibition','Training series'];
const subjects = ['local materials','community gardens','accessible spaces','water quality','coastal ecology','regional archives'];
const submitterId = 'de761d86-8b3a-4500-9d05-bf45736ca138';
try {
  await db.$transaction(async tx => {
    // No credential is created for this fixture identity.
    const submitter = await tx.authUser.upsert({where:{id:submitterId},update:{},
      create:{id:submitterId,name:'Demo contributor',email:'demo-contributor@example.invalid'}});
    if (submitter.email !== 'demo-contributor@example.invalid') throw Error('Reserved demo identity is in use');
    const orgs = [];
    for (const slug of ['demo-field-studio','demo-coastal-studio','demo-regional-studio']) {
      const org = await tx.organisation.upsert({where:{slug},update:{},create:{name:slug.split('-').slice(1).map(s=>s[0].toUpperCase()+s.slice(1)).join(' '),
        slug,newsroomActive:true,isDemo:true,verificationStatus:'verified'}});
      if (!org.isDemo) throw Error('Reserved demo newsroom is in use');
      orgs.push(org);
    }
    const tag = await tx.tag.upsert({where:{slug:'fieldwork'},update:{},create:{name:'Fieldwork',slug:'fieldwork'}});
    for (let n=0; n<36+hidden.length; n++) {
      const published = n<36;
      const status = published ? 'Published' : hidden[n-36];
      const slug = published ? 'demo-bulletin-'+String(n+1).padStart(2,'0') : 'demo-private-'+status.toLowerCase();
      const org = orgs[n%orgs.length];
      const existing = await tx.release.findUnique({where:{slug}});
      if (existing) {
        if (!existing.isDemo || existing.organisationId!==org.id) throw Error('Reserved demo release is in use');
        continue;
      }
      const date = new Date(Date.UTC(2026,1,1+Math.floor(n/2),0,0));
      const title = n === 35 ? `Field notes on "estuaries" & wetlands <spring> — a reader's guide ]]>` :
        published ? projects[n%6]+' on '+subjects[Math.floor(n/6)] : 'Private fixture '+status;
      const city = await tx.city.findFirstOrThrow({where:{slug:cities[n%cities.length],region:{country:'NZ'}}});
      const industry = await tx.industry.findUniqueOrThrow({where:{slug:industries[n%4]}});
      const data = {title, summary:org.name+' shares a sample announcement from '+city.name+'.',
        body:'This demonstration announcement describes '+subjects[Math.floor(n/6)%6]+'.\n\nThe sample is provided for exploring the New Zealand release archive.'};
      const release = await tx.release.create({data:{...data, slug,status,isDemo:true,organisationId:org.id,
        publishedAt:published ? date : status==='Scheduled' ? new Date('2099-01-01T00:00:00Z') : null,
        featured:published && n%8===0,featuredAt:published && n%8===0 ? date : null}});
      const owned = {releaseId:release.id,organisationId:org.id};
      if (status !== 'Draft') await tx.releaseVersion.create({data:{...owned,submittedById:submitterId,number:1,snapshot:data,submittedAt:date}});
      await tx.releaseIndustry.create({data:{...owned,industryId:industry.id}});
      await tx.releaseRegion.create({data:{...owned,regionId:city.regionId}});
      await tx.releaseCity.create({data:{...owned,cityId:city.id}});
      await tx.releaseTag.create({data:{...owned,tagId:tag.id}});
    }
  },{timeout:60000});
} finally { await db.$disconnect(); }
