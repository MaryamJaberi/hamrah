import type { admin } from '@/lib/supabase/admin';

type Db = ReturnType<typeof admin>;

/** Internal dh_meetups row that holds one saved profile per person. It is not a real meetup. */
export const DIRECTORY_CODE = '__profiles__';

/** Never leaves the server through a profile that somebody else can open. */
export const NEVER_PUBLIC = new Set(['private_challenges', 'psych', 'email', 'contact', 'avail', 'allergy', 'access']);

export const CHALLENGES = new Set([
  'weight_journey',
  'adhd',
  'social_anxiety',
  'new_in_town',
  'hard_season',
  'habit_reset',
  'low_energy',
]);

/** How many private options one search may use. */
export const MAX_CHALLENGES = 3;

export function isConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  return Boolean(url) && !url.includes('example.supabase.co');
}

export async function directoryId(db: Db, create = false): Promise<string | null> {
  const { data } = await db.from('dh_meetups').select('id').eq('code', DIRECTORY_CODE).maybeSingle();
  if (data?.id || !create) return data?.id ?? null;
  const { data: created } = await db
    .from('dh_meetups')
    .insert({ code: DIRECTORY_CODE, title: 'پروفایل‌های دورهمی', organizer_name: 'همراه', options: [], women_only: false })
    .select('id')
    .single();
  return created?.id ?? null;
}

/** Only the answers the owner switched to public. */
export function publicData(data: unknown, publicFields: unknown): Record<string, unknown> {
  const src = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  const out: Record<string, unknown> = {};
  for (const k of Array.isArray(publicFields) ? publicFields : []) {
    if (typeof k === 'string' && !NEVER_PUBLIC.has(k) && k in src) out[k] = src[k];
  }
  return out;
}

/** What the public feed may know about a meetup: no venue, address, notes or exact place. */
export function publicFinal(final: any) {
  if (!final || typeof final !== 'object') return null;
  const out: Record<string, unknown> = {};
  for (const k of ['d', 't', 'city', 'city_fa', 'audience', 'rhythm', 'expires_at', 'archived']) {
    if (final[k] !== undefined) out[k] = final[k];
  }
  if (final.location && typeof final.location === 'object') {
    const { place, ...rest } = final.location;
    out.location = rest.mode === 'exact' ? { ...rest, ...(place ? { place_hidden: true } : {}) } : final.location;
  }
  return out;
}
