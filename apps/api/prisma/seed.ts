import 'dotenv/config';
import { PrismaClient, Role, ProjectStatus, IdentityKind } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes, createHash } from 'node:crypto';
import { createMariaDbAdapter } from '../src/prisma/adapter';

const prisma = new PrismaClient({
  adapter: createMariaDbAdapter(process.env.DATABASE_URL ?? 'mysql://root@localhost:3306/banana_studio'),
});

/**
 * Demo data for a local instance.
 *
 * The owner password is never hardcoded: set SEED_OWNER_PASSWORD, or let the
 * script mint a random one and print it once. Seeding also writes the
 * installation marker, which closes the setup wizard — so it refuses to run
 * against NODE_ENV=production unless you really mean it.
 */
const OWNER_EMAIL = process.env.SEED_OWNER_EMAIL ?? 'owner@example.com';
const OWNER_PASSWORD = process.env.SEED_OWNER_PASSWORD ?? randomBytes(12).toString('base64url');
const PASSWORD_WAS_GENERATED = !process.env.SEED_OWNER_PASSWORD;

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_ALLOW_PRODUCTION !== '1') {
    throw new Error(
      'Refusing to seed demo accounts with NODE_ENV=production. ' +
        'Set SEED_ALLOW_PRODUCTION=1 if this is really what you want.',
    );
  }

  // Settings singleton
  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  // Installation marker
  await prisma.installation.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  // Owner + team
  const passwordHash = await argon2.hash(OWNER_PASSWORD);
  const members = [
    { name: 'Studio Owner', email: OWNER_EMAIL, role: Role.owner, hue: 152 },
    { name: 'Demo Admin', email: 'admin@example.com', role: Role.admin, hue: 55 },
    { name: 'Demo Member', email: 'member@example.com', role: Role.member, hue: 220 },
    { name: 'Demo Viewer', email: 'viewer@example.com', role: Role.viewer, hue: 300 },
  ];
  for (const m of members) {
    await prisma.user.upsert({
      where: { email: m.email },
      update: { name: m.name, role: m.role, hue: m.hue },
      create: { ...m, passwordHash },
    });
  }

  // Projects (mirror the web mock)
  const projects = [
    {
      id: 'aurora',
      name: 'Aurora Coffee — Summer',
      clientName: 'Aurora Coffee Co.',
      clientDetails:
        'Specialty coffee roaster. Audience: urban, design-literate 25–40. Warm, unhurried, tactile.',
      status: ProjectStatus.active,
      accent: 'oklch(0.72 0.13 55)',
      palette: ['oklch(0.72 0.13 55)', 'oklch(0.45 0.07 40)', 'oklch(0.93 0.03 90)'],
      assets: [
        { name: 'Logo · mark', kind: IdentityKind.logo, swatch: 'oklch(0.45 0.07 40)' },
        { name: 'Palette · warm', kind: IdentityKind.palette, swatch: 'oklch(0.72 0.13 55)' },
        { name: 'Brand guide.pdf', kind: IdentityKind.guide, swatch: 'oklch(0.5 0.02 60)' },
      ],
    },
    {
      id: 'lumen',
      name: 'Lumen Skincare',
      clientName: 'Lumen Labs',
      clientDetails: 'Clean skincare. Cool, clinical-but-soft. Glassy, fresh, dewy.',
      status: ProjectStatus.active,
      accent: 'oklch(0.7 0.1 200)',
      palette: ['oklch(0.78 0.08 200)', 'oklch(0.62 0.1 220)', 'oklch(0.95 0.02 200)'],
      assets: [{ name: 'Logo · wordmark', kind: IdentityKind.logo, swatch: 'oklch(0.62 0.1 220)' }],
    },
    {
      id: 'monstera',
      name: 'Monstera Interiors',
      clientName: 'Monstera Studio',
      clientDetails: 'Biophilic interior design. Earthy, calm, botanical.',
      status: ProjectStatus.active,
      accent: 'oklch(0.55 0.12 150)',
      palette: ['oklch(0.55 0.12 150)', 'oklch(0.4 0.06 150)', 'oklch(0.9 0.04 120)'],
      assets: [{ name: 'Logo · leaf', kind: IdentityKind.logo, swatch: 'oklch(0.55 0.12 150)' }],
    },
    {
      id: 'atlas',
      name: 'Atlas Watches — Launch',
      clientName: 'Atlas Time',
      clientDetails: 'Luxury automatic watches. Dramatic, precise, dark.',
      status: ProjectStatus.draft,
      accent: 'oklch(0.7 0.09 85)',
      palette: ['oklch(0.7 0.09 85)', 'oklch(0.3 0.02 250)', 'oklch(0.85 0.06 80)'],
      assets: [{ name: 'Logo', kind: IdentityKind.logo, swatch: 'oklch(0.7 0.09 85)' }],
    },
    {
      id: 'kite',
      name: 'Kite Travel',
      clientName: 'Kite Co.',
      clientDetails: 'Boutique travel agency. Bright, optimistic, sun-washed.',
      status: ProjectStatus.archived,
      accent: 'oklch(0.72 0.14 35)',
      palette: ['oklch(0.72 0.14 35)', 'oklch(0.68 0.12 220)', 'oklch(0.92 0.05 80)'],
      assets: [{ name: 'Logo', kind: IdentityKind.logo, swatch: 'oklch(0.72 0.14 35)' }],
    },
  ];

  for (const p of projects) {
    const { assets, palette, ...data } = p;
    await prisma.project.upsert({
      where: { id: p.id },
      update: {},
      create: {
        ...data,
        palette: JSON.stringify(palette),
        identityAssets: { create: assets },
      },
    });
  }

  // MCP connector token — printed once here, because it is not retrievable later.
  let mcpToken: string | null = null;
  const existingToken = await prisma.mcpToken.findFirst();
  if (!existingToken) {
    mcpToken = `mcp_sk_${randomBytes(24).toString('hex')}`;
    // Only the hash is stored, so this is genuinely the one chance to copy it.
    await prisma.mcpToken.create({
      data: {
        tokenHash: createHash('sha256').update(mcpToken).digest('hex'),
        prefix: mcpToken.slice(0, 14),
        name: 'Default connector',
      },
    });
  }

   
  console.log('');
  console.log('✓ Seed complete.');
  console.log(`  Owner email:    ${OWNER_EMAIL}`);
  if (PASSWORD_WAS_GENERATED) {
    console.log(`  Owner password: ${OWNER_PASSWORD}   <-- generated, shown once, save it now`);
  } else {
    console.log('  Owner password: (the SEED_OWNER_PASSWORD you provided)');
  }
  if (mcpToken) {
    console.log(`  MCP token:      ${mcpToken}   <-- shown once, save it now`);
  }
  console.log('');
   
}

main()
  .catch((e) => {
     
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
