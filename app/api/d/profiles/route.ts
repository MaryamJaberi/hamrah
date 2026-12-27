import { NextResponse } from 'next/server';
import { admin } from '@/lib/supabase/admin';
import { getSession } from '@/lib/supabase/server';
import { DIRECTORY_CODE, directoryId, isConfigured, publicData, publicFinal } from '@/lib/dorehami/directory';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{32}$/;
const TEST_TITLE = /e2e|تست دورهمی/i;
const MAX_NEW_PER_HOUR = 120;

/** The signed-in caller, only if they have a Hamrah profile that is not banned. */
async function currentMember(db: ReturnType<typeof admin>): Promise<string | null> {
  const { user } = await getSession().catch(() => ({ user: null }));
  if (!user) return null;
  const { data } = await db.from('profiles').select('id').eq('id', user.id).eq('is_banned', false).maybeSingle();
  return data?.id ?? null;
}

/**
 * GET /api/d/profiles            → recent public meetups. There is no list of people.
 * GET /api/d/profiles?id=<uuid>  → one shared profile: the name and the answers its owner made public.
 * GET /api/d/profiles?mine=1     → the signed-in caller's own saved profile.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const id = params.get('id');
  if (id !== null || params.has('mine')) {
    if (!isConfigured() || (id !== null && !UUID.test(id))) return NextResponse.json({ profile: null });
    const db = admin();
    if (id !== null) {
      const { data: r } = await db.from('dh_responses').select('id,name,data,public_fields').eq('id', id).maybeSingle();
      if (!r) return NextResponse.json({ profile: null });
      const data = publicData(r.data, r.public_fields);
      return NextResponse.json({ profile: { id: r.id, name: r.name, data, public_fields: Object.keys(data) } });
    }
    const [me, dirId] = await Promise.all([currentMember(db), directoryId(db)]);
    if (!me || !dirId) return NextResponse.json({ profile: null });
    const { data: r } = await db
      .from('dh_responses')
      .select('id,name,data,public_fields')
      .eq('meetup_id', dirId)
      .eq('user_id', me)
      .maybeSingle();
    return NextResponse.json({ profile: r ?? null });
  }

  if (!isConfigured()) return NextResponse.json({ recentMeetups: [] });
  const db = admin();
  const { data: meetups } = await db
    .from('dh_meetups')
    .select('id,code,title,organizer_name,final,expires_at,is_archived,created_at')
    .neq('code', DIRECTORY_CODE)
    .order('created_at', { ascending: false })
    .limit(30);

  const open = (meetups ?? [])
    .filter((m: any) => {
      if (TEST_TITLE.test(m.title ?? '')) return false;
      if (m.is_archived || m.final?.archived) return false;
      if (m.final?.audience?.visibility === 'private') return false;
      const exp = m.expires_at || m.final?.expires_at;
      if (exp) {
        const expMs = /^\d{4}-\d{2}-\d{2}$/.test(String(exp))
          ? new Date(`${exp}T23:59:59.000Z`).getTime()
          : new Date(exp).getTime();
        if (!Number.isNaN(expMs) && expMs < Date.now()) return false;
      }
      return true;
    })
    .slice(0, 10);

  const counts = await Promise.all(
    open.map((m: any) => db.from('dh_responses').select('id', { count: 'exact', head: true }).eq('meetup_id', m.id)),
  );
  const recentMeetups = open.map((m: any, i: number) => {
    const final = publicFinal(m.final);
    return {
      code: m.code,
      title: m.title,
      organizer_name: m.organizer_name,
      count: counts[i].count ?? 0,
      final,
      location: final?.location || null,
      audience: final?.audience || null,
      rhythm: final?.rhythm || null,
      expires_at: m.expires_at || m.final?.expires_at || null,
      is_archived: false,
      created_at: m.created_at,
    };
  });
  return NextResponse.json({ recentMeetups });
}

/**
 * POST /api/d/profiles: save my reusable Dorehami profile.
 * A row is changed only by its owner: the signed-in account it belongs to, or the browser holding its
 * edit token. Names are never used to find a row. Everyone else gets a new row.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? '').trim().slice(0, 40);
  if (!name) return NextResponse.json({ error: 'name_required' }, { status: 400 });
  const data: Record<string, unknown> =
    body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? { ...body.data } : {};
  const SHORT_STRIP = ['diet', 'allergy', 'dislikes', 'alcohol', 'smoke', 'weed', 'access', 'contact'];
  delete data.avail; // day votes belong to one meetup
  delete data.email; // stays in the browser
  for (const k of SHORT_STRIP) delete data[k];
  const publicFields = Array.isArray(body.public_fields)
    ? body.public_fields
        .filter((x: unknown): x is string => typeof x === 'string' && !['private_challenges', 'psych', 'email', 'pub_v', ...SHORT_STRIP].includes(x))
        .slice(0, 40)
    : [];
  const token = typeof body.edit_token === 'string' && TOKEN.test(body.edit_token) ? body.edit_token : null;

  if (!isConfigured()) return NextResponse.json({ error: 'profile_directory_unavailable' }, { status: 503 });
  const db = admin();
  const dirId = await directoryId(db, true).catch(() => null);
  if (!dirId) return NextResponse.json({ error: 'profile_directory_unavailable' }, { status: 503 });
  const me = await currentMember(db);

  type Row = { id: string; data: Record<string, unknown> | null; user_id: string | null };
  const find = async (column: 'user_id' | 'edit_token', value: string) =>
    (await db.from('dh_responses').select('id,data,user_id').eq('meetup_id', dirId).eq(column, value).maybeSingle())
      .data as Row | null;
  let existing = me ? await find('user_id', me) : null;
  if (!existing && token) {
    const byToken = await find('edit_token', token);
    // a signed-in person may adopt their own guest row, never a row that belongs to another account
    if (byToken && (!me || !byToken.user_id)) existing = byToken;
  }

  // forms that do not show these two must not erase them
  for (const k of ['private_challenges', 'psych']) {
    if (!(k in data) && existing?.data && k in existing.data) data[k] = existing.data[k];
  }
  const row = { name, data, public_fields: publicFields, user_id: me ?? existing?.user_id ?? null };

  if (!existing) {
    const { count } = await db
      .from('dh_responses')
      .select('id', { count: 'exact', head: true })
      .eq('meetup_id', dirId)
      .gte('created_at', new Date(Date.now() - 3600_000).toISOString());
    if ((count ?? 0) >= MAX_NEW_PER_HOUR) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }
  const { data: saved, error } = existing
    ? await db
        .from('dh_responses')
        .update({ ...row, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select('id,edit_token')
        .single()
    : await db.from('dh_responses').insert({ meetup_id: dirId, ...row }).select('id,edit_token').single();
  if (error || !saved) return NextResponse.json({ error: 'save_failed' }, { status: 400 });
  return NextResponse.json({ ok: true, name, id: saved.id, edit_token: saved.edit_token });
}
