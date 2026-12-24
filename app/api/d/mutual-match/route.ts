import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api-auth';
import { admin } from '@/lib/supabase/admin';
import { CHALLENGES, MAX_CHALLENGES, directoryId } from '@/lib/dorehami/directory';

const PSYCH_KEYS = ['social_energy', 'friendship_style', 'focus_rhythm', 'social_lang'];

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const record = (v: unknown): Record<string, any> => (v && typeof v === 'object' ? (v as Record<string, any>) : {});

/**
 * POST /api/d/mutual-match
 * Works only for signed-in members, and only from the profile they saved: nothing in the request body is
 * trusted. Two members see each other's name when both saved the same private option (or have at least two
 * matching quiz results). An option only one of them chose is never returned.
 */
export async function POST() {
  const { user, error } = await requireUser();
  if (error) return error;
  try {
    const db = admin();
    const dirId = await directoryId(db);
    if (!dirId) return NextResponse.json({ matches: [] });
    const { data: mine } = await db
      .from('dh_responses')
      .select('data')
      .eq('meetup_id', dirId)
      .eq('user_id', user.id)
      .maybeSingle();
    const my = record(mine?.data);
    const myChallenges = Array.from(new Set(strings(my.private_challenges).filter((c) => CHALLENGES.has(c))));
    const myPsych = record(my.psych);
    if (myChallenges.length > MAX_CHALLENGES) return NextResponse.json({ error: 'too_many_options' }, { status: 400 });
    if (!myChallenges.length && !Object.keys(myPsych).length) return NextResponse.json({ matches: [] });

    const [{ data: rows, error: rowsErr }, { data: blocks, error: blocksErr }] = await Promise.all([
      db
        .from('dh_responses')
        .select('name,data,public_fields,user_id,profiles!inner(is_banned)')
        .eq('meetup_id', dirId)
        .neq('user_id', user.id)
        .eq('profiles.is_banned', false)
        .order('updated_at', { ascending: false })
        .limit(500),
      db.from('blocks').select('user_id,blocked_id').or(`user_id.eq.${user.id},blocked_id.eq.${user.id}`),
    ]);
    if (rowsErr || blocksErr) throw rowsErr ?? blocksErr;
    const blocked = new Set((blocks ?? []).flatMap((b) => [b.user_id, b.blocked_id]));

    const cities = (d: Record<string, any>) => [...strings(d.can_cities), ...(d.origin?.key ? [String(d.origin.key)] : [])];
    const myCities = new Set(cities(my));
    const myHobbies = new Set([...strings(my.hobbies), ...strings(my.activities)]);

    const matches = (rows ?? []).flatMap((r) => {
      if (blocked.has(r.user_id)) return [];
      const d = record(r.data);
      const shared_challenges = strings(d.private_challenges).filter((c) => myChallenges.includes(c));
      const theirPsych = record(d.psych);
      const overlap = PSYCH_KEYS.filter((k) => myPsych[k] && myPsych[k] === theirPsych[k]).length;
      if (!shared_challenges.length && overlap < 2) return [];

      // hard clashes on smoke and alcohol
      if ((my.smoke === 'bothers' && d.smoke === 'smoke') || (d.smoke === 'bothers' && my.smoke === 'smoke')) return [];
      if ((my.alcohol === 'none_place' && d.alcohol === 'drink') || (d.alcohol === 'none_place' && my.alcohol === 'drink')) return [];

      // cities and hobbies are shown only if their owner made them public
      const pub = new Set(strings(r.public_fields));
      const seen: Record<string, any> = Object.fromEntries(Object.entries(d).filter(([k]) => pub.has(k)));
      const shared_cities = Array.from(new Set(cities(seen).filter((c) => myCities.has(c))));
      const shared_hobbies = Array.from(
        new Set([...strings(seen.hobbies), ...strings(seen.activities)].filter((h) => myHobbies.has(h))),
      );
      const score = shared_challenges.length * 40 + overlap * 18 + shared_cities.length * 25 + shared_hobbies.length * 10;
      return [{ score, match: { name: r.name, shared_challenges, shared_cities, shared_hobbies, psych_fit: overlap >= 2 } }];
    });
    matches.sort((a, b) => b.score - a.score);
    return NextResponse.json({ matches: matches.slice(0, 10).map((m) => m.match) });
  } catch (err) {
    console.error('Error in /api/d/mutual-match:', err);
    return NextResponse.json({ error: 'match_failed' }, { status: 500 });
  }
}
