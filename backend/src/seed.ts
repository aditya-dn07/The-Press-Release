import 'dotenv/config';
import { localSeedUrl } from './seed-environment.js';
import { PrismaClient } from './generated/prisma/client.js';
import { createAdapter } from './prisma.service.js';

const regions = [
  ['northland', 'Northland'], ['auckland', 'Auckland'], ['waikato', 'Waikato'],
  ['bay-of-plenty', 'Bay of Plenty'], ['gisborne', 'Gisborne'], ['hawkes-bay', "Hawke's Bay"],
  ['taranaki', 'Taranaki'], ['manawatu-whanganui', 'Manawatū-Whanganui'],
  ['wellington', 'Wellington'], ['tasman', 'Tasman'], ['nelson', 'Nelson'],
  ['marlborough', 'Marlborough'], ['west-coast', 'West Coast'], ['canterbury', 'Canterbury'],
  ['otago', 'Otago'], ['southland', 'Southland'],
];
const industries = [
  { slug: 'placeholder-industry-a', name: '[Placeholder] Industry A' },
  { slug: 'placeholder-industry-b', name: '[Placeholder] Industry B' },
];

const url = localSeedUrl();
const db = new PrismaClient({ adapter: createAdapter(url) });
try {
  await db.$transaction(async (tx) => {
    // Also used before the identity upgrade. Target only migration 1 columns
    // and let the database apply defaults introduced by later migrations.
    await tx.$executeRaw`INSERT INTO "Region" (country,slug,name)
      SELECT 'NZ',item->>0,item->>1 FROM jsonb_array_elements(${JSON.stringify(regions)}::jsonb) item
      ON CONFLICT (country,slug) DO NOTHING`;
    await tx.$executeRaw`INSERT INTO "Industry" (slug,name)
      SELECT item->>'slug',item->>'name' FROM jsonb_array_elements(${JSON.stringify(industries)}::jsonb) item
      ON CONFLICT (slug) DO NOTHING`;
  });
} finally {
  await db.$disconnect();
}
