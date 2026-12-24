import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import { admin } from '@/lib/supabase/admin';
import { roundLoc } from '@/lib/outings';
import PlanClient from './PlanClient';

export const dynamic = 'force-dynamic';

export default async function PlanPage({ params }: { params: { id: string } }) {
  const { supabase, user } = await getSession();
  const [{ data: rawPlan }, { data: msgs }] = await Promise.all([
    supabase.rpc('outing_plan_detail', { p_plan: params.id }),
    supabase.from('outing_messages').select('id,sender,body,created_at').eq('plan_id', params.id).order('created_at').limit(200),
  ]);
  if (!rawPlan) notFound();

  const plan = rawPlan as any;
  const joinedMembers: any[] = (plan.members ?? []).filter((m: any) => m.status === 'joined');
  const joinedIds = joinedMembers.map((m) => m.id);

  // Enrich with member availability windows & midpoint center from:
  // 1) outing_plan_members (plan-specific overrides)
  // 2) linked Dorehami meetup responses (dh_responses for this plan's meetup)
  // 3) Dorehami saved member prefs (dh_member_prefs)
  // 4) Hamrah outing profile (outing_profiles)
  if (joinedIds.length > 0) {
    const db = admin();
    const [{ data: memRows }, { data: profRows }, { data: dhPrefsRows }, { data: linkedMeetup }] = await Promise.all([
      db.from('outing_plan_members').select('*').eq('plan_id', params.id).in('user_id', joinedIds),
      db.from('outing_profiles').select('user_id,area_label,area_lat,area_lng,free_slots,activities').in('user_id', joinedIds),
      db.from('dh_member_prefs').select('user_id,data,public_fields').in('user_id', joinedIds),
      db.from('dh_meetups').select('id,code,final').eq('plan_id', params.id).maybeSingle(),
    ]);

    if (linkedMeetup?.code) {
      plan.dh_code = linkedMeetup.code;
    }

    let dhRespRows: any[] = [];
    if (linkedMeetup?.id) {
      const { data: rRows } = await db
        .from('dh_responses')
        .select('id,user_id,name,data,public_fields')
        .eq('meetup_id', linkedMeetup.id);
      dhRespRows = rRows ?? [];
    }

    const NL_CITY_COORDS: Record<string, { fa: string; lat: number; lng: number }> = {
      rotterdam: { fa: 'روتردام', lat: 51.9244, lng: 4.469 },
      denhaag: { fa: 'دن‌هاخ (لاهه)', lat: 52.0809, lng: 4.3249 },
      delft: { fa: 'دلفت', lat: 52.0067, lng: 4.3566 },
      leiden: { fa: 'لایدن', lat: 52.166, lng: 4.4818 },
      gouda: { fa: 'خاودا (گودا)', lat: 52.0175, lng: 4.7046 },
      dordrecht: { fa: 'دوردرخت', lat: 51.8075, lng: 4.6683 },
      zoetermeer: { fa: 'زوترمیر', lat: 52.0573, lng: 4.493 },
      schiedam: { fa: 'سخیدام', lat: 51.9213, lng: 4.4089 },
      utrecht: { fa: 'اوترخت', lat: 52.0894, lng: 5.1101 },
      amsterdam: { fa: 'آمستردام', lat: 52.3789, lng: 4.9003 },
      haarlem: { fa: 'هارلم', lat: 52.3877, lng: 4.6383 },
      eindhoven: { fa: 'آیندهوون', lat: 51.4416, lng: 5.4697 },
      breda: { fa: 'بردا', lat: 51.5955, lng: 4.7798 },
      tilburg: { fa: 'تیلبورگ', lat: 51.5606, lng: 5.0837 },
      groningen: { fa: 'خرونینگن', lat: 53.2106, lng: 6.5648 },
    };

    const memById = new Map((memRows ?? []).map((r: any) => [r.user_id, r]));
    const profById = new Map((profRows ?? []).map((r: any) => [r.user_id, r]));
    // Answers are tied to a member by account only. Two people can share a display name.
    const dhPrefById = new Map((dhPrefsRows ?? []).map((r: any) => [r.user_id, r]));
    const dhRespByUserId = new Map<string, any>();
    for (const r of dhRespRows) if (r.user_id) dhRespByUserId.set(r.user_id, r);
    // A name goes next to an answer only if its owner switched that answer to public.
    const isPublic = (row: any, field: string) => Array.isArray(row?.public_fields) && row.public_fields.includes(field);

    const extractDhInfo = (d: any) => {
      if (!d || typeof d !== 'object') {
        return { label: '', lat: null as number | null, lng: null as number | null, slots: [] as string[], acts: [] as string[], hobbies: [] as string[], canCities: [] as string[] };
      }
      const orig = d.origin && typeof d.origin === 'object' ? d.origin : null;
      const canCities = Array.isArray(d.can_cities) ? d.can_cities.filter((x: unknown): x is string => typeof x === 'string') : [];
      const firstCityCoord = canCities.map((k: string) => NL_CITY_COORDS[k]).find(Boolean);
      const label = orig?.fa || orig?.label || (canCities.length ? canCities.map((k: string) => NL_CITY_COORDS[k]?.fa || k).join('، ') : '');
      const lat = orig?.lat != null ? Number(orig.lat) : (firstCityCoord?.lat ?? null);
      const lng = orig?.lng != null ? Number(orig.lng) : (firstCityCoord?.lng ?? null);
      const slots = Array.isArray(d.free_windows) ? d.free_windows.filter((x: unknown): x is string => typeof x === 'string') : [];
      const acts = Array.isArray(d.activities) ? d.activities.filter((x: unknown): x is string => typeof x === 'string') : [];
      const hobbies = Array.isArray(d.hobbies) ? d.hobbies.filter((x: unknown): x is string => typeof x === 'string') : [];
      return { label, lat, lng, slots, acts, hobbies, canCities };
    };

    const slotCounts = new Map<string, { count: number; names: string[] }>();
    const cityVotes = new Map<string, number>();
    let sumLat = 0, sumLng = 0, locCount = 0;
    const countedUserIds = new Set<string>();
    const countedNames = new Set<string>();

    for (const m of joinedMembers) {
      countedUserIds.add(m.id);
      if (m.name) countedNames.add(String(m.name).trim().toLowerCase());
      const mr: any = memById.get(m.id);
      const pr: any = profById.get(m.id);
      const respRow = dhRespByUserId.get(m.id);
      const prefRow = dhPrefById.get(m.id);
      const dr = extractDhInfo(respRow?.data);
      const dp = extractDhInfo(prefRow?.data);

      const lat = mr?.area_lat ?? dr.lat ?? dp.lat ?? pr?.area_lat ?? null;
      const lng = mr?.area_lng ?? dr.lng ?? dp.lng ?? pr?.area_lng ?? null;
      const areaLabel = mr?.area_label || dr.label || dp.label || pr?.area_label || '';
      const slots: string[] =
        mr?.free_slots?.length ? mr.free_slots :
        dr.slots.length ? dr.slots :
        dp.slots.length ? dp.slots :
        (pr?.free_slots ?? []);
      const nameSlots =
        mr?.free_slots?.length ? true :
        dr.slots.length ? isPublic(respRow, 'free_windows') :
        dp.slots.length ? isPublic(prefRow, 'free_windows') :
        true;
      const acts: string[] =
        mr?.activities?.length ? mr.activities :
        dr.acts.length ? dr.acts :
        dp.acts.length ? dp.acts :
        (pr?.activities ?? []);

      if (lat != null && lng != null) {
        sumLat += Number(lat);
        sumLng += Number(lng);
        locCount++;
      }
      for (const ck of dr.canCities) {
        cityVotes.set(ck, (cityVotes.get(ck) ?? 0) + 1);
      }
      for (const s of slots) {
        const cur = slotCounts.get(s) ?? { count: 0, names: [] };
        cur.count++;
        if (nameSlots) cur.names.push(m.name);
        slotCounts.set(s, cur);
      }
      m.has_prefs = Boolean(areaLabel || lat != null || slots.length > 0 || acts.length > 0);
    }

    // Also include ALL Dorehami guest respondents (who answered /d/<code> without signing in)
    // so /out/p/[id] shows the EXACT same group times, midpoint city, and people as /d/<code>!
    const dhGuests: Array<{ id: string; name: string; hobbies: string[]; area_label: string }> = [];
    for (const r of dhRespRows) {
      const cleanName = String(r.name ?? '').trim();
      if (!cleanName) continue;
      if (r.user_id && countedUserIds.has(r.user_id)) continue;
      if (countedNames.has(cleanName.toLowerCase())) continue;
      countedNames.add(cleanName.toLowerCase());

      const dr = extractDhInfo(r.data);
      // the card shows only public answers; private ones still count below, without a name
      const shown = extractDhInfo(Object.fromEntries(Object.entries(r.data ?? {}).filter(([k]) => isPublic(r, k))));
      dhGuests.push({ id: `dh-${r.id}`, name: cleanName, hobbies: shown.hobbies, area_label: shown.label });
      if (dr.lat != null && dr.lng != null) {
        sumLat += dr.lat;
        sumLng += dr.lng;
        locCount++;
      }
      for (const ck of dr.canCities) {
        cityVotes.set(ck, (cityVotes.get(ck) ?? 0) + 1);
      }
      for (const s of dr.slots) {
        const cur = slotCounts.get(s) ?? { count: 0, names: [] };
        cur.count++;
        if (isPublic(r, 'free_windows')) cur.names.push(cleanName);
        slotCounts.set(s, cur);
      }
    }

    plan.dh_guests = dhGuests;
    plan.suggested_windows = [...slotCounts.entries()]
      .map(([slot, v]) => ({ slot, count: v.count, names: v.names }))
      .sort((a, b) => b.count - a.count || a.slot.localeCompare(b.slot))
      .slice(0, 6);

    // Pick top voted city if clear consensus (matching /d/<code>), otherwise midpoint of origins
    const topVotedCity = [...cityVotes.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topVotedCity && topVotedCity[1] >= 2 && NL_CITY_COORDS[topVotedCity[0]]) {
      const c = NL_CITY_COORDS[topVotedCity[0]];
      plan.center = { lat: roundLoc(c.lat), lng: roundLoc(c.lng), count: topVotedCity[1], label: c.fa };
    } else if (locCount > 0) {
      plan.center = { lat: roundLoc(sumLat / locCount), lng: roundLoc(sumLng / locCount), count: locCount };
    }

    const myMem: any = memById.get(user!.id);
    const myProf: any = profById.get(user!.id);
    const myDr = extractDhInfo(dhRespByUserId.get(user!.id)?.data);
    const myDp = extractDhInfo(dhPrefById.get(user!.id)?.data);
    const eventLocLabel = (linkedMeetup?.final as any)?.location?.city_label || plan.area_label || '';

    const mySlots: string[] =
      myMem?.free_slots?.length ? myMem.free_slots :
      myDr.slots.length ? myDr.slots :
      myDp.slots.length ? myDp.slots :
      (myProf?.free_slots ?? []);
    const myActs: string[] =
      myMem?.activities?.length ? myMem.activities :
      myDr.acts.length ? myDr.acts :
      myDp.acts.length ? myDp.acts :
      (myProf?.activities ?? []);
    const myLat = myMem?.area_lat ?? myDr.lat ?? myDp.lat ?? myProf?.area_lat ?? plan.area_lat ?? null;
    const myLng = myMem?.area_lng ?? myDr.lng ?? myDp.lng ?? myProf?.area_lng ?? plan.area_lng ?? null;
    const myLabel = myMem?.area_label || myDr.label || myDp.label || myProf?.area_label || eventLocLabel;

    plan.my_prefs = {
      area_label: myLabel,
      area_lat: myLat != null ? Number(myLat) : null,
      area_lng: myLng != null ? Number(myLng) : null,
      free_slots: mySlots,
      activities: myActs,
      checked_in: Boolean(myLabel || myLat != null || mySlots.length > 0 || myActs.length > 0),
    };
  }

  return <PlanClient plan={plan} me={user!.id} initialMsgs={msgs ?? []} appUrl={process.env.NEXT_PUBLIC_APP_URL ?? ''} />;
}
