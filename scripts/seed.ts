// One-off local seed for end-to-end testing against the mock Redis server.
// Not part of the app's runtime — there is currently no self-service way to
// create the first admin account in production either (see the note in the
// final report); this replicates what a manual bootstrap script would do.
import bcrypt from 'bcryptjs';

async function seed() {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  if (process.env.ALLOW_TEST_SEED !== 'true') {
    throw new Error('Refusing to seed: set ALLOW_TEST_SEED=true for local test data only.');
  }
  if (!redisUrl) {
    throw new Error('UPSTASH_REDIS_REST_URL must point to the local mock Redis server.');
  }

  const hostname = new URL(redisUrl).hostname.replace(/^\[|\]$/g, '');
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Refusing to seed a non-local Redis endpoint.');
  }

  const { userStorage, memberStorage, siteSettingsStorage } = await import('../src/lib/storage/redis');
  await siteSettingsStorage.upsert({});

  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 12);
  const admin = await userStorage.create({
    username: 'admin',
    email: 'admin@example.com',
    passwordHash: adminPasswordHash,
    role: 'ADMIN',
    isActive: true,
  });
  console.log('Created admin user:', admin.id, admin.username);

  const memberPasswordHash = await bcrypt.hash('MemberPass123!', 12);
  const memberUser = await userStorage.create({
    username: 'lewis',
    email: 'lewis@example.com',
    passwordHash: memberPasswordHash,
    role: 'MEMBER',
    isActive: true,
  });
  console.log('Created member user (no linked profile yet):', memberUser.id, memberUser.username);

  const linkedMemberUser = await userStorage.create({
    username: 'kato',
    email: 'kato@example.com',
    passwordHash: memberPasswordHash,
    role: 'MEMBER',
    isActive: true,
  });
  const profile = await memberStorage.create({
    userId: linkedMemberUser.id,
    displayName: 'Kato Musiimenta',
    slug: 'kato-musiimenta',
    instrument: 'Guitar',
    role: 'Lead Guitarist',
    currentSchool: 'Makerere University',
    biography: 'Been playing guitar since S2. Still can\'t read music, but the ear works fine.',
    featured: false,
    isPublic: true,
    status: 'ACTIVE',
    orderIndex: 0,
    socialLinks: {},
  });
  console.log('Created member user WITH linked profile:', linkedMemberUser.id, linkedMemberUser.username, '-> profile', profile.id);

  console.log('\n--- Seed complete ---');
  console.log('Admin login:  admin / AdminPass123!');
  console.log('Member (no profile) login: lewis / MemberPass123!');
  console.log('Member (with profile) login: kato / MemberPass123!');
}

seed().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
