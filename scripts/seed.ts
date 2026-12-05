// One-off local seed for end-to-end testing against the mock Redis server.
// Not part of the app's runtime — there is currently no self-service way to
// create the first admin account in production either (see the note in the
// final report); this replicates what a manual bootstrap script would do.
import bcrypt from 'bcryptjs';
import { userStorage, memberStorage, siteSettingsStorage } from '../src/lib/storage/redis';

async function seed() {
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
    isPublic: true,
    status: 'ACTIVE',
    socialLinks: {},
  } as any);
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
