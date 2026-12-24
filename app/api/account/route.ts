import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api-auth';
import { admin } from '@/lib/supabase/admin';

/** Tables that hold rows about a member, and the columns that say whose row it is. */
const OWNED: Record<string, string[]> = {
  profiles: ['id'],
  goals: ['user_id'],
  requests: ['from_user', 'to_user'],
  connections: ['user_a', 'user_b'],
  reviews: ['reviewer', 'reviewee'],
  reports: ['reporter'],
  blocks: ['user_id'],
  payments: ['buyer', 'seller'],
  kyc_submissions: ['user_id'],
  push_subs: ['user_id'],
  native_push_tokens: ['user_id'],
  outing_profiles: ['user_id'],
  outing_lifestyle: ['user_id'],
  outing_plans: ['organizer'],
  outing_plan_members: ['user_id'],
  outing_plan_slots: ['added_by'],
  outing_plan_places: ['added_by'],
  outing_slot_votes: ['user_id'],
  outing_place_votes: ['user_id'],
  outing_messages: ['sender'],
  outing_intents: ['user_id'],
  outing_intent_responses: ['user_id'],
  dh_meetups: ['organizer_id'],
  dh_responses: ['user_id'],
  dh_member_prefs: ['user_id'],
};
/** Conversations: I get the ones I take part in. */
const BY_CONNECTION = ['messages', 'sessions'];
/** Access keys, not personal data. */
const SECRETS = ['admin_token', 'edit_token'];

/** GET: export my data as JSON. Every query is limited to my own rows, also for admins. */
export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const db = admin();
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), email: user.email, phone: user.phone };
  const failed: string[] = [];
  const keep = (table: string, res: { data: any[] | null; error: unknown }) => {
    if (res.error) failed.push(table);
    out[table] = (res.data ?? []).map((row) => Object.fromEntries(Object.entries(row).filter(([k]) => !SECRETS.includes(k))));
  };

  await Promise.all(
    Object.entries(OWNED).map(async ([table, columns]) =>
      keep(table, await db.from(table).select('*').or(columns.map((c) => `${c}.eq.${user.id}`).join(',')).limit(5000)),
    ),
  );
  const connectionIds = ((out.connections as { id: string }[]) ?? []).map((c) => c.id);
  await Promise.all(
    BY_CONNECTION.map(async (table) =>
      keep(table, connectionIds.length ? await db.from(table).select('*').in('connection_id', connectionIds).limit(5000) : { data: [], error: null }),
    ),
  );
  if (failed.length) out.incomplete = failed; // say so instead of silently leaving a table out
  return new NextResponse(JSON.stringify(out, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="hamrah-data.json"' } });
}

/** DELETE: remove KYC files and Dorehami answers, then the auth user (profile and related rows cascade). */
export async function DELETE() {
  const { user, error } = await requireUser();
  if (error) return error;
  const db = admin();
  const fail = (message: string) => NextResponse.json({ error: message }, { status: 500 });

  const { data: files, error: listErr } = await db.storage.from('kyc').list(user.id);
  if (listErr) return fail(listErr.message);
  if (files?.length) {
    const { error: rmErr } = await db.storage.from('kyc').remove(files.map((f) => `${user.id}/${f.name}`));
    if (rmErr) return fail(rmErr.message);
  }
  // These rows only lose their account link when the profile goes, so the content is removed here.
  // Meetups stay for the other people in them, without the organizer's name.
  const { error: ansErr } = await db.from('dh_responses').delete().eq('user_id', user.id);
  if (ansErr) return fail(ansErr.message);
  const { error: orgErr } = await db.from('dh_meetups').update({ organizer_name: null }).eq('organizer_id', user.id);
  if (orgErr) return fail(orgErr.message);

  const { error: e } = await db.auth.admin.deleteUser(user.id);
  return e ? fail(e.message) : NextResponse.json({ ok: true });
}
