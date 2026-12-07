import 'dotenv/config';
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

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Missing DATABASE_URL');
const db = new PrismaClient({ adapter: createAdapter(url) });
try {
  await db.$transaction(async (tx) => {
    await tx.region.createMany({
      data: regions.map(([slug, name]) => ({ country: 'NZ', slug, name })),
      skipDuplicates: true,
    });
    await tx.industry.createMany({ data: industries, skipDuplicates: true });
  });
} finally {
  await db.$disconnect();
}
