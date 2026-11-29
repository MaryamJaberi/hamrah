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
      db.from('dh_member_prefs').select('user_id,data').in('user_id', joinedIds),
      db.from('dh_meetups').select('id,final').eq('plan_id', params.id).maybeSingle(),
    ]);

    let dhRespRows: any[] = [];
    if (linkedMeetup?.id) {
      const { data: rRows } = await db
        .from('dh_responses')
        .select('user_id,name,data')
        .eq('meetup_id', linkedMeetup.id);
      dhRespRows = rRows ?? [];
    }

    const memById = new Map((memRows ?? []).map((r: any) => [r.user_id, r]));
    const profById = new Map((profRows ?? []).map((r: any) => [r.user_id, r]));
    const dhPrefById = new Map((dhPrefsRows ?? []).map((r: any) => [r.user_id, r.data ?? {}]));
    const dhRespByUserId = new Map<string, any>();
    const dhRespByName = new Map<string, any>();
    for (const r of dhRespRows) {
      if (r.user_id) dhRespByUserId.set(r.user_id, r.data ?? {});
      if (r.name) dhRespByName.set(String(r.name).trim().toLowerCase(), r.data ?? {});
    }

    const extractDhInfo = (d: any) => {
      if (!d || typeof d !== 'object') return { label: '', lat: null as number | null, lng: null as number | null, slots: [] as string[], acts: [] as string[] };
      const orig = d.origin && typeof d.origin === 'object' ? d.origin : null;
      const canCities = Array.isArray(d.can_cities) ? d.can_cities : [];
      const label = orig?.fa || orig?.label || (canCities.length ? canCities.join('، ') : '');
      const lat = orig?.lat != null ? Number(orig.lat) : null;
      const lng = orig?.lng != null ? Number(orig.lng) : null;
      const slots = Array.isArray(d.free_windows) ? d.free_windows.filter((x: unknown): x is string => typeof x === 'string') : [];
      const acts = Array.isArray(d.activities) ? d.activities.filter((x: unknown): x is string => typeof x === 'string') : [];
      return { label, lat, lng, slots, acts };
    };

    const slotCounts = new Map<string, { count: number; names: string[] }>();
    let sumLat = 0, sumLng = 0, locCount = 0;

    for (const m of joinedMembers) {
      const mr: any = memById.get(m.id);
      const pr: any = profById.get(m.id);
      const dr = extractDhInfo(dhRespByUserId.get(m.id) ?? (m.name ? dhRespByName.get(String(m.name).trim().toLowerCase()) : null));
      const dp = extractDhInfo(dhPrefById.get(m.id));

      const lat = mr?.area_lat ?? dr.lat ?? dp.lat ?? pr?.area_lat ?? null;
      const lng = mr?.area_lng ?? dr.lng ?? dp.lng ?? pr?.area_lng ?? null;
      const areaLabel = mr?.area_label || dr.label || dp.label || pr?.area_label || '';
      const slots: string[] =
        mr?.free_slots?.length ? mr.free_slots :
        dr.slots.length ? dr.slots :
        dp.slots.length ? dp.slots :
        (pr?.free_slots ?? []);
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
      for (const s of slots) {
        const cur = slotCounts.get(s) ?? { count: 0, names: [] };
        cur.count++;
        cur.names.push(m.name);
        slotCounts.set(s, cur);
      }
      m.has_prefs = Boolean(areaLabel || lat != null || slots.length > 0 || acts.length > 0);
    }

    plan.suggested_windows = [...slotCounts.entries()]
      .map(([slot, v]) => ({ slot, count: v.count, names: v.names }))
      .sort((a, b) => b.count - a.count || a.slot.localeCompare(b.slot))
      .slice(0, 6);

    if (locCount > 0) {
      plan.center = { lat: roundLoc(sumLat / locCount), lng: roundLoc(sumLng / locCount), count: locCount };
    }

    const myMem: any = memById.get(user!.id);
    const myProf: any = profById.get(user!.id);
    const myMeCard = joinedMembers.find((m) => m.id === user!.id);
    const myDr = extractDhInfo(dhRespByUserId.get(user!.id) ?? (myMeCard?.name ? dhRespByName.get(String(myMeCard.name).trim().toLowerCase()) : null));
    const myDp = extractDhInfo(dhPrefById.get(user!.id));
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
