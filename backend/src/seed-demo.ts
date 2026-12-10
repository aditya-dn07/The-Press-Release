import 'dotenv/config';
import { PrismaClient } from './generated/prisma/client.js';
import { createAdapter } from './prisma.service.js';
import { localSeedUrl } from './seed-environment.js';

const db = new PrismaClient({ adapter: createAdapter(localSeedUrl()) });
const cities = [
  ['auckland', 'auckland', 'Auckland'], ['wellington', 'wellington', 'Wellington'],
  ['canterbury', 'christchurch', 'Christchurch'], ['otago', 'dunedin', 'Dunedin'],
  ['waikato', 'hamilton', 'Hamilton'],
];
const organisations = [
  { id: '83b0123f-cf77-4ded-b159-90c079a12c70', name: '[Demo] Harbour Studio', slug: 'demo-harbour-studio', region: 'auckland' },
  { id: 'f39312d6-fa69-4a0c-a38e-c65b70c41ff4', name: '[Demo] Southern Studio', slug: 'demo-southern-studio', region: 'otago' },
];
try {
  await db.$transaction(async tx => {
    await tx.industry.createMany({ data: [
      { slug: 'agriculture', name: 'Agriculture' }, { slug: 'technology', name: 'Technology' },
      { slug: 'tourism', name: 'Tourism' }, { slug: 'manufacturing', name: 'Manufacturing' },
    ], skipDuplicates: true });
    await tx.topic.createMany({ data: [
      { slug: 'research', name: 'Research' }, { slug: 'community', name: 'Community' },
    ], skipDuplicates: true });
    for (const [regionSlug, slug, name] of cities) {
      const region = await tx.region.findUniqueOrThrow({ where: { country_slug: { country: 'NZ', slug: regionSlug } } });
      await tx.city.createMany({ data: [{ regionId: region.id, slug, name }], skipDuplicates: true });
    }
    for (const demo of organisations) {
      const org = await tx.organisation.upsert({ where: { id: demo.id }, update: {},
        create: { id: demo.id, name: demo.name, verificationStatus: 'unverified', isDemo: true } });
      if (!org.isDemo) throw new Error('Reserved demo organisation ID already in use');
      const release = await tx.release.upsert({ where: { slug: demo.slug }, update: {},
        create: { organisationId: org.id, slug: demo.slug, title: demo.name + ' sample announcement', isDemo: true } });
      if (!release.isDemo || release.organisationId !== org.id) throw new Error('Reserved demo slug already in use');
      const region = await tx.region.findUniqueOrThrow({ where: { country_slug: { country: 'NZ', slug: demo.region } } });
      await tx.releaseRegion.createMany({ data: [{ releaseId: release.id, organisationId: org.id, regionId: region.id }], skipDuplicates: true });
    }
  });
} finally {
  await db.$disconnect();
}
