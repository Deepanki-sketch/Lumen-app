import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const DEMO_ARCHIVE_ID = '096c32ec-b7c5-4405-87d0-6e19b86684e6';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !anonKey || !serviceKey) {
  console.error('Missing Supabase env variables.');
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function anonClient() {
  return createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signedInClient(email, password) {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  return client;
}

async function main() {
  const suffix = randomBytes(4).toString('hex');
  const tempArchiveId = randomUUID();
  const pw = `Tmp!${randomBytes(12).toString('hex')}`;
  const usersToDelete = [];

  try {
    // 1. Anon client must be denied access to people and photos.
    const anon = anonClient();
    const { error: anonPeopleErr } = await anon.from('people').select('id').limit(1);
    assert.ok(anonPeopleErr, 'Expected anon select on people to fail');
    console.log('PASS: anon client denied on public.people');

    // 2. Create temporary disposable archive & 3 test users (primary, caregiver, outsider).
    const { error: archErr } = await admin
      .from('archives')
      .insert({ id: tempArchiveId, owner_name: 'RLS Test Archive', is_demo: false });
    if (archErr) throw archErr;

    const makeUser = async (tag) => {
      const email = `rls.${tag}.${suffix}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: pw,
        email_confirm: true,
      });
      if (error || !data.user) throw new Error(`Create user failed: ${error?.message}`);
      usersToDelete.push(data.user.id);
      return { id: data.user.id, email };
    };

    const primary = await makeUser('primary');
    const caregiver = await makeUser('caregiver');
    const outsider = await makeUser('outsider');

    await admin.from('archive_members').insert([
      { archive_id: tempArchiveId, user_id: caregiver.id, role: 'caregiver', is_owner: true },
      { archive_id: tempArchiveId, user_id: primary.id, role: 'primary', is_owner: false },
    ]);

    const seedPersonId = randomUUID();
    await admin.from('people').insert({
      id: seedPersonId,
      archive_id: tempArchiveId,
      display_name: 'Test Relative',
      status: 'verified',
      created_by: caregiver.id,
    });

    const primaryClient = await signedInClient(primary.email, pw);
    const caregiverClient = await signedInClient(caregiver.email, pw);
    const outsiderClient = await signedInClient(outsider.email, pw);

    // 3. Primary user cannot insert verified person or update/delete existing person.
    const { error: priInsPeopleErr } = await primaryClient.from('people').insert({
      archive_id: tempArchiveId,
      display_name: 'Unauthorised Insert',
      status: 'verified',
    });
    assert.ok(priInsPeopleErr, 'Primary user must not insert into people');

    const { data: priDelData } = await primaryClient
      .from('people')
      .delete()
      .eq('id', seedPersonId)
      .select('id');
    assert.equal(priDelData?.length ?? 0, 0, 'Primary user must not delete people');
    console.log('PASS: primary user blocked from writing/deleting permanent people records');

    // 4. Primary user cannot insert a verified reflection, only pending.
    const { error: priVerifiedRefErr } = await primaryClient.from('reflections').insert({
      archive_id: tempArchiveId,
      author_id: primary.id,
      body: 'Trying to skip review',
      person_id: seedPersonId,
      status: 'verified',
    });
    assert.ok(priVerifiedRefErr, 'Primary user must not insert verified reflection');

    const { data: priPendingRef, error: priPendingErr } = await primaryClient
      .from('reflections')
      .insert({
        archive_id: tempArchiveId,
        author_id: primary.id,
        body: 'Valid pending recollection',
        person_id: seedPersonId,
        status: 'pending',
      })
      .select('id')
      .single();
    assert.ifError(priPendingErr);
    assert.ok(priPendingRef?.id, 'Primary user should be allowed to submit pending reflection');

    const { data: priSelfApprove } = await primaryClient
      .from('reflections')
      .update({ status: 'verified' })
      .eq('id', priPendingRef.id)
      .select('id');
    assert.equal(priSelfApprove?.length ?? 0, 0, 'Primary user must not approve own reflection');
    console.log('PASS: primary user can submit pending reflection but cannot self-approve');

    // 5. Cross-archive outsider sees 0 rows in both temp archive and demo archive.
    const { data: crossTemp } = await outsiderClient
      .from('people')
      .select('id')
      .eq('archive_id', tempArchiveId);
    assert.equal(crossTemp?.length ?? 0, 0, 'Outsider must see 0 rows in temp archive');

    const { data: crossDemo } = await outsiderClient
      .from('people')
      .select('id')
      .eq('archive_id', DEMO_ARCHIVE_ID);
    assert.equal(crossDemo?.length ?? 0, 0, 'Outsider must see 0 rows in demo archive');
    console.log('PASS: cross-archive isolation verified');

    // 6. Revoked caregiver immediately loses read and write access.
    const { data: cgBefore } = await caregiverClient
      .from('people')
      .select('id')
      .eq('archive_id', tempArchiveId);
    assert.equal(cgBefore?.length, 1);

    await admin
      .from('archive_members')
      .update({ revoked_at: new Date().toISOString() })
      .eq('archive_id', tempArchiveId)
      .eq('user_id', caregiver.id);

    const { data: cgAfterRead } = await caregiverClient
      .from('people')
      .select('id')
      .eq('archive_id', tempArchiveId);
    assert.equal(cgAfterRead?.length ?? 0, 0, 'Revoked caregiver must lose read access');

    const { error: cgAfterWrite } = await caregiverClient.from('people').insert({
      archive_id: tempArchiveId,
      display_name: 'After Revoke',
      status: 'verified',
    });
    assert.ok(cgAfterWrite, 'Revoked caregiver must lose write access');
    console.log('PASS: revoked caregiver immediately lost read and write access');
  } finally {
    await admin.from('audit_logs').delete().eq('archive_id', tempArchiveId);
    await admin.from('archives').delete().eq('id', tempArchiveId);
    for (const uid of usersToDelete) {
      await admin.auth.admin.deleteUser(uid);
    }
    console.log('CLEANUP: temporary RLS test archive and users removed');
  }
}

main().catch((err) => {
  console.error('RLS verification failed:', err);
  process.exit(1);
});
