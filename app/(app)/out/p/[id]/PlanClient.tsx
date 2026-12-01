'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import OutCard from '@/components/OutCard';
import AreaPicker, { type Area } from '@/components/AreaPicker';
import { pickIcebreakers } from '@/lib/icebreakers';
import { DAYS, PARTS, activityIcon, directionsLink, errText, faDateTime, faNum, type OutCard as Card, type Place } from '@/lib/outings';

const LeafletMap = dynamic(() => import('@/components/LeafletMap'), { ssr: false, loading: () => <div className="h-[260px] rounded-2xl bg-[#EFEFF6] animate-pulse" /> });

type Slot = { id: string; starts_at: string; yes: number; maybe: number; no: number; mine: 'yes' | 'maybe' | 'no' | null; yes_names: string[] };
type PPlace = Place & { id: string; votes: number; mine: boolean };
type SuggestedWindow = { slot: string; count: number; names: string[] };
type MyPrefs = { area_label: string; area_lat: number | null; area_lng: number | null; free_slots: string[]; activities: string[]; checked_in: boolean };
type Plan = {
  id: string; title: string; note: string | null; status: string; invite_code: string; organizer: string; is_organizer: boolean;
  activity_options: string[]; area_label: string | null; area_lat: number | null; area_lng: number | null; women_only: boolean; max_people: number;
  chosen_slot: string | null; chosen_place: string | null; members: (Card & { has_prefs?: boolean })[]; slots: Slot[]; places: PPlace[];
  activity_tally: Record<string, number>; center: { lat: number | null; lng: number | null; count?: number; label?: string } | null; venue_hint: Record<string, boolean>;
  suggested_windows?: SuggestedWindow[]; my_prefs?: MyPrefs;
  dh_code?: string;
  dh_guests?: Array<{ id: string; name: string; hobbies?: string[]; area_label?: string }>;
};

const DAY_JS: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const PART_HOUR: Record<string, number> = { morning: 10, afternoon: 15, evening: 18, night: 20 };

/** Repairs UTF-8 Persian strings that were double-encoded as Windows-1252/Latin-1 (e.g. "Ø³Ø§Ø®") */
function fixMojibake(input: string): string {
  if (!input || !/[ØÙÛðÂ]/.test(input)) return input;
  try {
    // Only decode contiguous Latin-1/Windows-1252 segments so intact Persian substrings (like "دیدار نخست") stay untouched
    const cp1252: Record<number, number> = {
      0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
      0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91,
      0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98,
      0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f,
    };
    const dec = new TextDecoder('utf-8', { fatal: false });
    let out = '';
    let buf: number[] = [];
    const flush = () => {
      if (!buf.length) return;
      out += dec.decode(new Uint8Array(buf));
      buf = [];
    };
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      if (c <= 0xff) buf.push(c);
      else if (cp1252[c] !== undefined) buf.push(cp1252[c]);
      else { flush(); out += input[i]; }
    }
    flush();
    return out;
  } catch {
    return input;
  }
}

function formatWindowKey(slotKey: string) {
  const [d, p] = slotKey.split(':');
  const dl = DAYS.find(([k]) => k === d)?.[1] ?? d;
  const pl = PARTS.find(([k]) => k === p)?.[1] ?? p;
  return `${dl} ${pl}`;
}

function windowToNextIso(slotKey: string): string {
  const [d, p] = slotKey.split(':');
  const targetDay = DAY_JS[d] ?? 6;
  const hour = PART_HOUR[p] ?? 18;
  const now = new Date();
  const res = new Date(now);
  res.setMinutes(0, 0, 0);
  res.setHours(hour);
  let diff = (targetDay - now.getDay() + 7) % 7;
  if (diff === 0 && res.getTime() <= now.getTime() + 2 * 3600_000) diff = 7;
  res.setDate(now.getDate() + diff);
  return res.toISOString();
}
type Msg = { id: string; sender: string | null; body: string; created_at: string };

const TABS = [['when', '🗓️ کِی'], ['what', '✨ چی'], ['where', '📍 کجا'], ['who', '👥 کی‌ها'], ['talk', '💬 یخ‌شکن'], ['chat', '✉️ گفتگو']] as const;
type Tab = (typeof TABS)[number][0];

export default function PlanClient({ plan, me, initialMsgs, appUrl }: { plan: Plan; me: string; initialMsgs: Msg[]; appUrl: string }) {
  const supabase = createClient();
  const router = useRouter();
  const sp = useSearchParams();
  const [tab, setTab] = useState<Tab>(plan.status === 'confirmed' ? 'where' : 'when');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const joined = plan.members.filter((m) => m.status === 'joined');
  const dhGuests = plan.dh_guests ?? [];
  const totalPeople = joined.length + dhGuests.length;
  const names = useMemo(() => Object.fromEntries(plan.members.map((m) => [m.id, m])), [plan.members]);

  const run = async (fn: () => PromiseLike<{ error: any }>) => {
    setBusy(true); setErr('');
    const { error } = await fn();
    setBusy(false);
    if (error) setErr(errText(error.message)); else router.refresh();
    return !error;
  };

  // ---------- invite ----------
  // origin is read after mount: reading window during render made the server and browser HTML differ
  // (React hydration errors #418/#423/#425) whenever NEXT_PUBLIC_APP_URL is not set
  const [origin, setOrigin] = useState(appUrl || '');
  useEffect(() => { if (!appUrl) setOrigin(window.location.origin); }, [appUrl]);
  const link = `${origin}/out/join/${plan.invite_code}`;
  const [copied, setCopied] = useState(false);
  async function share() {
    const text = `بیا بریم بیرون: «${plan.title}» 🌆\n${link}`;
    if (navigator.share) { try { await navigator.share({ title: plan.title, text, url: link }); return; } catch { /* cancelled */ } }
    await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  // ---------- my check-in (where & when I can come) ----------
  const initPrefs = plan.my_prefs;
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [checkinStep, setCheckinStep] = useState<0 | 1 | 2>(0);
  const [myArea, setMyArea] = useState<Area>({
    label: initPrefs?.area_label ?? '',
    lat: initPrefs?.area_lat ?? null,
    lng: initPrefs?.area_lng ?? null,
  });
  const [myFreeSlots, setMyFreeSlots] = useState<string[]>(initPrefs?.free_slots ?? []);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState('');

  // ---------- when ----------
  const best = [...plan.slots].sort((a, b) => b.yes + b.maybe / 2 - (a.yes + a.maybe / 2))[0];
  const [newSlot, setNewSlot] = useState('');

  // ---------- what ----------
  const mine = plan.members.find((m) => m.id === me)?.plan_activities ?? initPrefs?.activities ?? [];
  const [myActs, setMyActs] = useState<string[]>(mine.length ? mine : plan.activity_options.slice(0, 1));
  const tally = plan.activity_tally ?? {};
  const topActivity = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] ?? plan.activity_options[0] ?? 'قهوه';

  async function saveMyPrefs() {
    setBusy(true); setErr(''); setPrefsSavedMsg('');
    try {
      const res = await fetch('/api/out/member-prefs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          areaLabel: myArea.label,
          lat: myArea.lat,
          lng: myArea.lng,
          freeSlots: myFreeSlots,
          activities: myActs,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(errText(j.error));
      } else {
        setCheckinOpen(false);
        setPrefsSavedMsg('شرایط تو ثبت شد و پیشنهاد هوشمند به‌روز شد ✓');
        setSugg(null);
        router.refresh();
      }
    } catch {
      setErr('ذخیره نشد. دوباره امتحان کن.');
    }
    setBusy(false);
  }

  async function adoptSuggestedWindow(slotKey: string) {
    const iso = windowToNextIso(slotKey);
    const targetMs = new Date(iso).getTime();
    const existing = plan.slots.find((s) => Math.abs(new Date(s.starts_at).getTime() - targetMs) < 2 * 3600_000);
    if (existing) {
      await run(() => supabase.rpc('vote_outing_slot', { p_slot: existing.id, p_answer: 'yes' }));
    } else {
      setBusy(true); setErr('');
      const { data: newId, error } = await supabase.rpc('add_outing_slot', { p_plan: plan.id, p_starts: iso });
      if (error) { setErr(errText(error.message)); setBusy(false); return; }
      if (newId) await supabase.rpc('vote_outing_slot', { p_slot: newId, p_answer: 'yes' });
      setBusy(false);
      router.refresh();
    }
  }

  // ---------- where ----------
  const center = plan.center?.lat != null ? { lat: Number(plan.center.lat), lng: Number(plan.center.lng) }
    : plan.area_lat != null ? { lat: Number(plan.area_lat), lng: Number(plan.area_lng) } : null;
  const [act, setAct] = useState(topActivity);
  const [sugg, setSugg] = useState<Place[] | null>(null);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [manual, setManual] = useState('');
  async function findPlaces() {
    if (!center) return;
    setLoadingPlaces(true);
    try {
      const r = await fetch(`/api/out/places?lat=${center.lat}&lng=${center.lng}&activity=${encodeURIComponent(act)}&r=3&plan=${plan.id}`, { signal: AbortSignal.timeout(30000) });
      const j = await r.json();
      setSugg(j.places ?? []);
    } catch { setSugg([]); }
    setLoadingPlaces(false);
  }
  useEffect(() => { if (sugg === null && center) findPlaces(); /* eslint-disable-next-line */ }, [tab, center?.lat, center?.lng, sugg]);
  const pins = useMemo(() => [
    ...plan.places.filter((p) => p.lat).map((p) => ({ lat: Number(p.lat), lng: Number(p.lng), label: `${p.name} · ${faNum(p.votes)} رأی`, highlight: true })),
    ...(sugg ?? []).filter((s) => !plan.places.some((p) => p.name === s.name)).slice(0, 15).map((s) => ({ lat: s.lat, lng: s.lng, label: s.name })),
  ], [plan.places, sugg]);
  const bestPlace = [...plan.places].sort((a, b) => b.votes - a.votes)[0];

  // ---------- confirm ----------
  const [cSlot, setCSlot] = useState(best?.id ?? '');
  const [cPlace, setCPlace] = useState(bestPlace?.id ?? '');
  useEffect(() => { if (!cSlot && best?.id) setCSlot(best.id); }, [best?.id, cSlot]);
  useEffect(() => { if (!cPlace && bestPlace?.id) setCPlace(bestPlace.id); }, [bestPlace?.id, cPlace]);
  async function confirmPlan() {
    const ok = await run(() => supabase.rpc('confirm_outing_plan', { p_plan: plan.id, p_slot: cSlot, p_place: cPlace || null }));
    if (ok) fetch('/api/out/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'confirmed', id: plan.id }) }).catch(() => {});
  }
  const chosenSlot = plan.slots.find((s) => s.id === plan.chosen_slot);
  const chosenPlace = plan.places.find((p) => p.id === plan.chosen_place);

  // ---------- icebreakers ----------
  const sharedHobbies = useMemo(() => {
    const count: Record<string, number> = {};
    joined.forEach((m) => (m.hobbies ?? []).forEach((h) => (count[h] = (count[h] ?? 0) + 1)));
    dhGuests.forEach((g) => (g.hobbies ?? []).forEach((h) => (count[h] = (count[h] ?? 0) + 1)));
    return Object.entries(count).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([h]) => h);
  }, [joined, dhGuests]);
  const [seed, setSeed] = useState(plan.id.charCodeAt(0) * 31);
  const ice = useMemo(() => pickIcebreakers({ hobbies: sharedHobbies, activity: topActivity, seed, n: 8 }), [sharedHobbies, topActivity, seed]);

  // ---------- chat ----------
  const [msgs, setMsgs] = useState<Msg[]>(initialMsgs);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ch = supabase.channel(`out-${plan.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'outing_messages', filter: `plan_id=eq.${plan.id}` },
        (p) => setMsgs((m) => (m.some((x) => x.id === (p.new as Msg).id) ? m : [...m, p.new as Msg])))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line
  }, [plan.id]);
  useEffect(() => { if (tab === 'chat') end.current?.scrollIntoView({ block: 'end' }); }, [msgs, tab]);
  async function send() {
    const body = text.trim(); if (!body || sending) return;
    setSending(true);
    const { error } = await supabase.from('outing_messages').insert({ plan_id: plan.id, sender: me, body });
    setSending(false);
    if (error) setErr(errText(error.message));
    else setText('');
  }

  return (
    <main className="page">
      <div className="flex items-start gap-2 mb-1">
        <h1 className="h1 !mb-1 flex-1">{plan.title}</h1>
        {plan.women_only && <span className="chip">👭 فقط خانم‌ها</span>}
      </div>
      {plan.note && <p className="text-xs text-muted mb-2">{plan.note}</p>}

      {/* Always-visible People & Shared Commonalities card */}
      <div className="card mb-3 border border-[#E5DFF7] bg-gradient-to-b from-[#FCFBFF] to-white space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold">👯‍♀️ اعضای این قرار ({faNum(totalPeople)} نفر)</p>
          <div className="flex items-center gap-2">
            {plan.dh_code && <a href={`/d/${plan.dh_code}?tab=result`} className="text-[11px] text-primary font-bold">صفحهٔ دورهمی ←</a>}
            <button type="button" className="text-[11px] text-primary font-bold" onClick={() => setTab('who')}>پروفایل‌ها</button>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {joined.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setTab('who')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#F5F3FF] border border-[#E3DCF7] shrink-0 text-xs font-semibold"
            >
              <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-bold">
                {(m.name || '؟').slice(0, 1)}
              </span>
              <span>{m.name}{m.id === me ? ' (تو)' : ''}</span>
            </button>
          ))}
          {dhGuests.map((g) => (
            <span
              key={g.id}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#F6FBF9] border border-[#D4F0E5] shrink-0 text-xs font-semibold text-[#006B4F]"
            >
              <span className="w-6 h-6 rounded-full bg-[#00805F] text-white flex items-center justify-center text-[11px] font-bold">
                {(g.name || '؟').slice(0, 1)}
              </span>
              <span>{g.name}</span>
            </span>
          ))}
        </div>

        {/* Shared commonalities */}
        <div className="bg-[#F6FBF9] border border-[#D4F0E5] rounded-xl p-2.5 space-y-1.5">
          <p className="text-xs font-bold text-[#006B4F]">✨ اشتراکات ما در این قرار:</p>
          {totalPeople < 2 ? (
            <p className="text-[11.5px] text-muted leading-relaxed">
              فعلاً فقط تو توی این قرار هستی — به محض اینکه دوستات با لینک دعوت بیان، <b>وقت‌های مشترک، علایق مشترک و نقطهٔ وسط همه</b> خودکار اینجا نمایش داده می‌شه 🌿
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 text-[11.5px]">
              {(plan.suggested_windows ?? [])[0] && (
                <span className="chip chip-accent !text-[11px]">
                  🗓️ بهترین وقت مشترک: {formatWindowKey(plan.suggested_windows![0].slot)} ({faNum(plan.suggested_windows![0].count)} نفر)
                </span>
              )}
              {plan.center?.label && (
                <span className="chip !text-[11px] bg-white">
                  📍 شهر مشترک: {plan.center.label}
                </span>
              )}
              {topActivity && (
                <span className="chip chip-ghost !text-[11px]">
                  {activityIcon(topActivity)} محبوب‌ترین کار: {topActivity}
                </span>
              )}
              {sharedHobbies.slice(0, 4).map((h) => (
                <span key={h} className="chip !text-[11px] bg-white">💛 {h}</span>
              ))}
              {sharedHobbies.length === 0 && !(plan.suggested_windows ?? []).length && (
                <span className="text-[11px] text-muted">وقتی اعضا وقت‌های آزاد و علایقشون رو بزنن، اشتراکات اینجا لیست می‌شه.</span>
              )}
            </div>
          )}
        </div>
      </div>

      {plan.status === 'confirmed' ? (
        <div className="card mb-3 border-2 border-accent-soft">
          <p className="text-sm font-bold">✅ قطعی شد</p>
          {chosenSlot && <p className="text-sm mt-1">🗓️ {faDateTime(chosenSlot.starts_at)}</p>}
          {chosenPlace && <p className="text-sm mt-1">📍 {chosenPlace.name}{chosenPlace.address ? ` — ${chosenPlace.address}` : ''}</p>}
          {chosenPlace?.lat && <a className="btn btn-sm mt-2" href={directionsLink({ lat: Number(chosenPlace.lat), lng: Number(chosenPlace.lng) })} target="_blank" rel="noopener noreferrer">مسیریابی</a>}
        </div>
      ) : (
        <>
          {/* Clear 3-step progress bar so the user immediately knows what to do next */}
          {(() => {
            const step1Done = Boolean(myArea.label || myArea.lat != null || myFreeSlots.length > 0);
            const step2Done = joined.length >= 2;
            const step3Done = plan.status === 'confirmed';
            const nextHint = !step1Done
              ? 'قدم اول: روی «ثبت شرایط من» بزن و بگو کِی و کجا راحتی.'
              : !step2Done
                ? 'قدم دوم: لینک دعوت رو برای دوستات بفرست تا بقیه هم بیان.'
                : !step3Done
                  ? 'قدم سوم: توی تب «🗓️ کِی» یه تاریخ و ساعت پیشنهاد بده تا رأی بدید.'
                  : plan.is_organizer
                    ? 'همه‌چیز آماده‌ست! پایین صفحه می‌تونی وقت و جای نهایی رو قطعی کنی.'
                    : 'به وقت‌ها و مکان‌ها رأی بده تا برگزارکننده برنامه رو قطعی کنه.';
            return (
              <div className="card mb-3 bg-[#FAF9FE] border border-[#E5DFF7] space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <span className={`chip flex-1 justify-center !text-[11px] ${step1Done ? 'chip-accent' : 'chip-on'}`}>۱. شرایط من {step1Done ? '✓' : ''}</span>
                  <span className={`chip flex-1 justify-center !text-[11px] ${step2Done ? 'chip-accent' : step1Done ? 'chip-on' : 'chip-ghost'}`}>۲. دعوت ({faNum(joined.length)}) {step2Done ? '✓' : ''}</span>
                  <span className={`chip flex-1 justify-center !text-[11px] ${step3Done ? 'chip-accent' : 'chip-ghost'}`}>۳. قطعی کردن</span>
                </div>
                <p className="text-xs text-[#433D59] leading-relaxed">💡 {nextHint}</p>
              </div>
            );
          })()}

          <div className={`card mb-3 space-y-2 ${sp.get('new') ? 'border-2 border-primary' : ''}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold">📤 دعوت دوستان ({faNum(joined.length)} از {faNum(plan.max_people)} نفر)</p>
                <code className="text-[11px] text-muted block truncate mt-0.5" dir="ltr">{link}</code>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <a
                  className="btn btn-sm !bg-[#128C7E] !text-white"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://wa.me/?text=${encodeURIComponent(`سلام 🌿 بیا با هم برای «${plan.title}» هماهنگ کنیم:\n${link}`)}`}
                >
                  واتس‌اپ
                </a>
                <button className="btn btn-sec btn-sm" onClick={share}>{copied ? 'کپی شد ✓' : 'کپی لینک'}</button>
              </div>
            </div>
            <div className="bg-[#FAF9FE] border border-[#ECE7FA] rounded-xl p-2 text-[11px] text-muted leading-relaxed">
              <b className="text-[#433D59] block mb-0.5">اگه این لینک رو بفرستی، بچه‌ها چیکار می‌کنن؟</b>
              ۱) روی لینک می‌زنن و وارد همین قرار می‌شن · ۲) وقت و شهرشون خودکار از پروفایلشون میاد (یا سریع می‌زنن) · ۳) اشتراکات، بهترین ساعت و جا اینجا حساب می‌شه و توی «✉️ گفتگو» هماهنگ می‌کنید.
            </div>
          </div>

          {/* 1. Conversational check-in for each member: where & when I can come */}
          <div className="card mb-3 border-2 border-primary-soft space-y-2" data-testid="member-checkin-card">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold">🙋‍♀️ شرایط من (کِی و کجا راحتم؟)</p>
                <p className="text-[11px] text-muted">
                  {myArea.label || myArea.lat != null ? `📍 ${myArea.label || 'محدوده ثبت‌شده'}` : '📍 شهر ثبت نشده'}
                  {' · '}
                  {myFreeSlots.length ? `🗓️ ${faNum(myFreeSlots.length)} وقت آزاد` : '🗓️ وقت آزاد ثبت نشده'}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sec btn-sm shrink-0"
                data-testid="toggle-member-checkin"
                onClick={() => { setCheckinOpen(!checkinOpen); setCheckinStep(0); }}
              >
                {checkinOpen ? 'بستن' : (myArea.label || myFreeSlots.length ? 'ویرایش ✎' : 'ثبت شرایط من')}
              </button>
            </div>

            {prefsSavedMsg && <p className="text-xs text-accent font-semibold" role="status">{prefsSavedMsg}</p>}

            {checkinOpen && (
              <div className="bg-[#F7F6FF] rounded-2xl p-3 space-y-3 mt-2">
                <div className="flex gap-1.5">
                  {(['📍 ۱. کجا هستی؟', '🗓️ ۲. کِی آزادی؟', '✨ ۳. چی دوست داری؟'] as const).map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setCheckinStep(idx as 0 | 1 | 2)}
                      className={`chip flex-1 justify-center !text-[11px] ${checkinStep === idx ? 'chip-on' : 'chip-ghost'}`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {checkinStep === 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold">از کدوم محدوده میای تا اپ وسطِ همه رو حساب کنه؟</p>
                    <AreaPicker value={myArea} onChange={setMyArea} />
                    <div className="flex justify-end">
                      <button type="button" className="btn btn-sm" onClick={() => setCheckinStep(1)}>بعدی: وقت‌های آزاد ←</button>
                    </div>
                  </div>
                )}

                {checkinStep === 1 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold">کدوم روزها و ساعت‌ها می‌تونی بیای؟</p>
                    <table className="w-full text-[11px] text-center border-separate border-spacing-1 bg-white rounded-xl p-1">
                      <thead>
                        <tr><th></th>{PARTS.map(([k, l]) => <th key={k} scope="col" className="font-semibold text-muted">{l}</th>)}</tr>
                      </thead>
                      <tbody>
                        {DAYS.map(([d, dl]) => (
                          <tr key={d}>
                            <th scope="row" className="text-right font-semibold">{dl}</th>
                            {PARTS.map(([pt, pl]) => {
                              const v = `${d}:${pt}`;
                              const on = myFreeSlots.includes(v);
                              return (
                                <td key={pt}>
                                  <button
                                    type="button"
                                    aria-pressed={on}
                                    aria-label={`بازه ${dl} ${pl}`}
                                    onClick={() => setMyFreeSlots(on ? myFreeSlots.filter((x) => x !== v) : [...myFreeSlots, v].slice(0, 28))}
                                    className={`w-full h-10 rounded-lg ${on ? 'bg-primary text-white' : 'bg-[#F1F1F7]'}`}
                                  >
                                    {on ? '✓' : ''}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="flex justify-between">
                      <button type="button" className="btn btn-sec btn-sm" onClick={() => setCheckinStep(0)}>→ قبلی</button>
                      <button type="button" className="btn btn-sm" onClick={() => setCheckinStep(2)}>بعدی: فعالیت ←</button>
                    </div>
                  </div>
                )}

                {checkinStep === 2 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold">ترجیح می‌دی با هم چی‌کار کنیم؟</p>
                    <div className="flex flex-wrap gap-1.5">
                      {plan.activity_options.map((a) => (
                        <button
                          key={a}
                          type="button"
                          aria-pressed={myActs.includes(a)}
                          onClick={() => setMyActs(myActs.includes(a) ? myActs.filter((x) => x !== a) : [...myActs, a])}
                          className={`chip ${myActs.includes(a) ? 'chip-on' : ''}`}
                        >
                          {activityIcon(a)} {a}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between pt-1">
                      <button type="button" className="btn btn-sec btn-sm" onClick={() => setCheckinStep(1)}>→ قبلی</button>
                      <button type="button" className="btn btn-sm" disabled={busy} onClick={saveMyPrefs}>
                        {busy ? '…' : 'ثبت شرایط من ✓'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Smart group time & midpoint venue suggestions (compact when empty to avoid clutter) */}
          {(() => {
            const hasTimeSugg = (plan.suggested_windows ?? []).length > 0 || Boolean(best);
            const hasPlaceSugg = Boolean(center);
            if (!hasTimeSugg && !hasPlaceSugg) {
              return (
                <div className="card mb-3 border border-accent-soft bg-[#F6FBF9]" data-testid="smart-suggestions-card">
                  <p className="text-xs text-[#006B4F] leading-relaxed">
                    ✨ <b>پیشنهاد هوشمند:</b> وقتی اعضا بالا محدوده و وقت آزادشون رو بزنن، بهترین زمان و جای وسط برای همه خودکار اینجا نمایش داده می‌شه.
                  </p>
                </div>
              );
            }
            return (
          <div className="card mb-3 border-2 border-accent-soft space-y-2.5" data-testid="smart-suggestions-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">✨ پیشنهاد هوشمند برای جمع شما</p>
              <span className="chip chip-accent !text-[10px]">{activityIcon(topActivity)} {topActivity}</span>
            </div>

            {hasTimeSugg && (
            <div className="bg-[#F6FBF9] rounded-xl p-2.5 space-y-1.5">
              <p className="text-xs font-bold text-[#00805F]">🗓️ بهترین زمان مشترک:</p>
              {(plan.suggested_windows ?? []).length > 0 ? (
                (plan.suggested_windows ?? []).slice(0, 3).map((w) => {
                  const nextIso = windowToNextIso(w.slot);
                  const targetMs = new Date(nextIso).getTime();
                  const existing = plan.slots.find((s) => Math.abs(new Date(s.starts_at).getTime() - targetMs) < 2 * 3600_000);
                  return (
                    <div key={w.slot} className="flex items-center justify-between gap-2 text-xs bg-white rounded-lg p-2 border border-line">
                      <div className="min-w-0 flex-1">
                        <b className="block">{formatWindowKey(w.slot)} ({faDateTime(nextIso)})</b>
                        <span className="text-[11px] text-muted">
                          هماهنگ با {faNum(w.count)} از {faNum(totalPeople)} نفر{w.names?.length ? ` (${w.names.join('، ')})` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={busy || existing?.mine === 'yes'}
                        onClick={() => adoptSuggestedWindow(w.slot)}
                        className={`chip shrink-0 !text-[11px] ${existing?.mine === 'yes' ? 'chip-accent' : 'chip-on'}`}
                      >
                        {existing?.mine === 'yes' ? '✓ موافقی' : existing ? '👍 منم می‌تونم' : '＋ انتخاب این وقت'}
                      </button>
                    </div>
                  );
                })
              ) : best ? (
                <p className="text-xs">
                  بهترین وقت فعلی در رأی‌گیری: <b>{faDateTime(best.starts_at)}</b> (✅ {faNum(best.yes)} نفر)
                </p>
              ) : null}
            </div>
            )}

            {hasPlaceSugg && (
            <div className="bg-[#F7F6FF] rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-primary">📍 بهترین مکان در نقطهٔ میانی جمع:</p>
                {center && <button type="button" className="text-[11px] text-primary underline" onClick={() => setTab('where')}>دیدن روی نقشه</button>}
              </div>
              {bestPlace && (
                <div className="flex items-center justify-between gap-2 text-xs bg-white rounded-lg p-2 border border-accent">
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">⭐ {bestPlace.name}</b>
                    <span className="text-[11px] text-muted">{faNum(bestPlace.votes)} رأی موافق در گروه{bestPlace.address ? ` · ${bestPlace.address}` : ''}</span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => supabase.rpc('toggle_outing_place_vote', { p_place: bestPlace.id }))}
                    className={`chip !text-[11px] ${bestPlace.mine ? 'chip-on' : ''}`}
                  >
                    👍 {faNum(bestPlace.votes)}
                  </button>
                </div>
              )}
              {loadingPlaces && (
                <div className="space-y-2 py-1" role="status">
                  <div className="flex items-center gap-2 text-xs text-primary font-semibold">
                    <span className="inline-block w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    <span>در حال پیدا کردن بهترین جاهای نزدیک به وسطِ جمع…</span>
                  </div>
                  <div className="h-11 rounded-lg bg-white/80 border border-line animate-pulse" />
                  <div className="h-11 rounded-lg bg-white/80 border border-line animate-pulse" />
                </div>
              )}
              {(sugg ?? []).filter((s) => !plan.places.some((p) => p.name === s.name)).slice(0, 2).map((s) => (
                <div key={s.name + s.lat} className="flex items-center justify-between gap-2 text-xs bg-white rounded-lg p-2 border border-line">
                  <div className="min-w-0 flex-1">
                    <b className="block truncate" dir="auto">{s.name}</b>
                    <span className="text-[11px] text-muted block truncate" dir="auto">{s.address || 'نزدیک به مرکز محدودهٔ اعضا'}</span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => supabase.rpc('add_outing_place', { p_plan: plan.id, p_place: { ...s, kind: topActivity } }))}
                    className="chip chip-on shrink-0 !text-[11px]"
                  >
                    ＋ انتخاب جا
                  </button>
                </div>
              ))}
              {!loadingPlaces && !bestPlace && sugg !== null && sugg.length === 0 && (
                <div className="bg-white rounded-lg p-2.5 border border-line space-y-2 text-xs">
                  <p className="text-muted">الان سرویس نقشهٔ آزاد شلوغ بود و پیشنهادی برنگرداند.</p>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className="chip chip-on !text-[11px]" onClick={findPlaces}>🔄 تلاش دوباره</button>
                    {center && (
                      <a
                        className="chip chip-ghost !text-[11px]"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`https://www.google.com/maps/search/${encodeURIComponent(topActivity)}/@${center.lat},${center.lng},14z`}
                      >
                        🗺️ دیدن در گوگل‌مپ
                      </a>
                    )}
                    <button type="button" className="chip chip-ghost !text-[11px]" onClick={() => setTab('where')}>✏️ نوشتن اسم جا</button>
                  </div>
                </div>
              )}
            </div>
            )}
          </div>
            );
          })()}
        </>
      )}

      <div role="tablist" aria-label="بخش‌های برنامه" className="flex gap-1 overflow-x-auto pb-2 -mx-1 px-1">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`chip shrink-0 py-2 ${tab === k ? 'chip-on' : 'chip-ghost'}`}>{l}</button>
        ))}
      </div>
      {err && <p className="text-sm text-warn my-2" role="alert">{err}</p>}
      {busy && (
        <div className="flex items-center gap-2 text-xs text-primary font-semibold bg-[#F5F2FF] border border-[#E0D7FA] rounded-xl px-3 py-2 my-2" role="status">
          <span className="inline-block w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <span>در حال ثبت و به‌روزرسانی…</span>
        </div>
      )}

      <section role="tabpanel" className="mt-2">
        {tab === 'when' && (<>
          {plan.slots.length === 0 && (
            <div className="card text-xs text-muted text-center mb-2 leading-relaxed">
              هنوز تاریخ و ساعتی اضافه نشده — پایین یه تاریخ پیشنهاد بده یا بالا روی «ثبت شرایط من» بزن تا بهترین وقت مشترک پیدا بشه.
            </div>
          )}
          {plan.slots.map((s) => {
            const isBest = best?.id === s.id && s.yes > 0;
            return (
              <div key={s.id} className={`card mb-2 ${isBest ? 'border-2 border-accent' : ''}`}>
                <div className="flex items-center gap-2">
                  <b className="text-sm flex-1">{faDateTime(s.starts_at)}</b>
                  {isBest && <span className="chip chip-accent">بهترین تا الان</span>}
                </div>
                <div className="h-2 rounded-full bg-[#EFEFF6] mt-2 overflow-hidden flex" aria-hidden>
                  <span className="bg-accent" style={{ width: `${(s.yes / Math.max(joined.length, 1)) * 100}%` }} />
                  <span className="bg-[#FDCB6E]" style={{ width: `${(s.maybe / Math.max(joined.length, 1)) * 100}%` }} />
                </div>
                <p className="text-[11px] text-muted mt-1">✅ {faNum(s.yes)} · 🤔 {faNum(s.maybe)} · ❌ {faNum(s.no)}{s.yes_names.length ? ` — ${s.yes_names.join('، ')}` : ''}</p>
                {plan.status === 'collecting' && (
                  <div className="flex gap-1.5 mt-2" role="radiogroup" aria-label="جواب من">
                    {([['yes', '✅ می‌تونم'], ['maybe', '🤔 شاید'], ['no', '❌ نه']] as const).map(([v, l]) => (
                      <button key={v} role="radio" aria-checked={s.mine === v} disabled={busy}
                        onClick={() => run(() => supabase.rpc('vote_outing_slot', { p_slot: s.id, p_answer: s.mine === v ? null : v }))}
                        className={`chip flex-1 justify-center py-2 ${s.mine === v ? 'chip-on' : ''}`}>{l}</button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {plan.status === 'collecting' && (
            <div className="card flex gap-2">
              <input type="datetime-local" className="input !py-2" dir="ltr" aria-label="وقت جدید" value={newSlot} onChange={(e) => setNewSlot(e.target.value)} />
              <button className="btn btn-sm" disabled={!newSlot || busy} onClick={async () => { if (await run(() => supabase.rpc('add_outing_slot', { p_plan: plan.id, p_starts: new Date(newSlot).toISOString() }))) setNewSlot(''); }}>＋ وقت</button>
            </div>
          )}
        </>)}

        {tab === 'what' && (
          <div className="card">
            <p className="label">تو دوست داری کدوم‌ها رو انجام بدیم؟</p>
            <div className="flex flex-wrap gap-1.5">
              {plan.activity_options.map((a) => (
                <button key={a} aria-pressed={myActs.includes(a)} onClick={() => setMyActs(myActs.includes(a) ? myActs.filter((x) => x !== a) : [...myActs, a])}
                  className={`chip ${myActs.includes(a) ? 'chip-on' : ''}`}>{activityIcon(a)} {a} {tally[a] ? `· ${faNum(tally[a])}` : ''}</button>
              ))}
            </div>
            <button className="btn btn-sm mt-3" disabled={busy} onClick={() => run(() => supabase.rpc('set_outing_activities', { p_plan: plan.id, p_activities: myActs }))}>ثبت رأی</button>
            {Object.keys(tally).length > 0 && <p className="text-xs text-muted mt-3">فعلاً محبوب‌ترین: <b>{activityIcon(topActivity)} {topActivity}</b></p>}
          </div>
        )}

        {tab === 'where' && (<>
          {!center ? (
            <div className="card text-sm text-muted space-y-2">
              <p>برای پیشنهاد جا، یک محدوده لازم است تا نقطهٔ وسط جمع حساب شود.</p>
              <button type="button" className="btn btn-sec btn-sm" onClick={() => { setCheckinOpen(true); setCheckinStep(0); }}>📍 ثبت محدودهٔ من</button>
            </div>
          ) : (<>
            <div className="flex gap-2 mb-2 overflow-x-auto">
              {(plan.activity_options.length ? plan.activity_options : ['قهوه']).map((a) => (
                <button key={a} onClick={() => { setAct(a); setSugg(null); }} aria-pressed={act === a} className={`chip shrink-0 ${act === a ? 'chip-on' : 'chip-ghost'}`}>{activityIcon(a)} {a}</button>
              ))}
              <button className="chip chip-accent shrink-0" onClick={findPlaces} disabled={loadingPlaces}>{loadingPlaces ? '…' : '🔄 جستجو'}</button>
            </div>
            <LeafletMap center={center} pins={pins} circleKm={3} />
            {plan.venue_hint?.prefer_alcohol_free && <p className="text-[11px] text-muted mt-1">جاهای بدون الکل جلوتر نشان داده شده‌اند.</p>}
          </>)}

          <h2 className="section">جاهای پیشنهادی گروه</h2>
          {plan.places.length === 0 && <p className="text-xs text-muted">هنوز جایی اضافه نشده. از پیشنهادهای زیر اضافه کن یا اسم جایی را بنویس.</p>}
          {[...plan.places].sort((a, b) => b.votes - a.votes).map((p) => (
            <div key={p.id} className="card mb-2 flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <b className="text-sm block truncate">{p.name}</b>
                {p.address && <span className="text-[11px] text-muted block truncate">{p.address}</span>}
                <span className="text-[11px] text-muted">{faNum(p.votes)} رأی</span>
                {p.url && <a className="text-[11px] text-primary ms-2" href={p.url} target="_blank" rel="noopener noreferrer">جزئیات</a>}
              </div>
              <button className={`chip ${p.mine ? 'chip-on' : ''}`} aria-pressed={p.mine} disabled={busy}
                onClick={() => run(() => supabase.rpc('toggle_outing_place_vote', { p_place: p.id }))}>👍</button>
            </div>
          ))}
          <div className="card flex gap-2 mt-2">
            <input className="input !py-2" aria-label="اسم جا" placeholder="یه جای دیگه بلدی؟ اسمش را بنویس" maxLength={120} value={manual} onChange={(e) => setManual(e.target.value)} />
            <button className="btn btn-sm" disabled={!manual.trim() || busy} onClick={async () => { if (await run(() => supabase.rpc('add_outing_place', { p_plan: plan.id, p_place: { name: manual.trim(), provider: 'manual' } }))) setManual(''); }}>＋</button>
          </div>

          {loadingPlaces && (
            <div className="card my-2 space-y-2" role="status">
              <div className="flex items-center gap-2 text-xs text-primary font-semibold">
                <span className="inline-block w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                <span>در حال جستجوی مکان‌های پیشنهادی روی نقشه…</span>
              </div>
              <div className="h-12 rounded-xl bg-[#F3F2F9] animate-pulse" />
              <div className="h-12 rounded-xl bg-[#F3F2F9] animate-pulse" />
            </div>
          )}
          {sugg && sugg.length > 0 && <>
            <h2 className="section">پیشنهاد نقشه برای {act}</h2>
            {sugg.filter((s) => !plan.places.some((p) => p.name === s.name)).slice(0, 12).map((s) => (
              <div key={s.name + s.lat} className="card mb-2 flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <b className="text-sm block truncate" dir="auto">{s.name}</b>
                  <span className="text-[11px] text-muted block truncate" dir="auto">{[s.address, ...(s.tags ?? [])].filter(Boolean).join(' · ')}</span>
                </div>
                <button className="btn btn-sec btn-sm" disabled={busy} onClick={() => run(() => supabase.rpc('add_outing_place', { p_plan: plan.id, p_place: { ...s, kind: act } }))}>＋ به گروه</button>
              </div>
            ))}
          </>}
          {sugg && sugg.length === 0 && !loadingPlaces && <p className="text-xs text-muted mt-2">چیزی پیدا نشد؛ یک فعالیت دیگر را امتحان کن یا اسم جا را دستی بنویس.</p>}
          <p className="text-[10px] text-muted mt-3">دادهٔ نقشه: © OpenStreetMap contributors</p>
        </>)}

        {tab === 'who' && (<>
          {plan.members.map((m) => <OutCard key={m.id} c={m} self={m.id === me} />)}
          <p className="text-[11px] text-muted">🔒 مصرف الکل/ماریجوانا/سیگار هر کس فقط وقتی اینجا دیده می‌شود که هم او و هم تو آن را «دوطرفه» گذاشته باشید.</p>
        </>)}

        {tab === 'talk' && (<>
          {sharedHobbies.length > 0 && <p className="text-xs text-muted mb-2">علاقه‌های مشترک گروه: {sharedHobbies.slice(0, 5).join('، ')}</p>}
          {ice.map((q, i) => (
            <div key={i} className="card mb-2">
              <span className={`chip !text-[10px] ${q.kind === 'بازی' ? 'chip-accent' : 'chip-ghost'}`}>{q.kind}{q.tag ? ` · ${q.tag}` : ''}</span>
              <p className="text-sm font-bold mt-1">{q.text}</p>
              {q.how && <p className="text-xs text-muted mt-1">{q.how}</p>}
            </div>
          ))}
          <button className="btn btn-sec w-full" onClick={() => setSeed(seed + 7)}>🎲 چندتا دیگه</button>
        </>)}

        {tab === 'chat' && (
          <div className="card">
            <div className="space-y-2 max-h-[55vh] overflow-y-auto" aria-live="polite">
              {msgs.length === 0 && (
                <p className="text-center text-xs text-muted py-4">💬 هنوز پیامی نیست — اولین سلام رو تو بفرست!</p>
              )}
              {msgs.map((m) => m.sender === null ? (
                <p key={m.id} className="text-center text-[11px] text-muted bg-[#F8F7FC] rounded-xl px-3 py-2 leading-relaxed">{fixMojibake(m.body)}</p>
              ) : (
                <div key={m.id} className={`flex ${m.sender === me ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.sender === me ? 'bg-primary text-white' : 'bg-[#F1F1F7]'}`} dir="auto">
                    {m.sender !== me && <span className="block text-[10px] font-bold text-muted">{names[m.sender]?.name ?? '…'}</span>}
                    {fixMojibake(m.body)}
                  </div>
                </div>
              ))}
              <div ref={end} />
            </div>
            {plan.status !== 'cancelled' && (
              <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
                <input className="input !py-2" aria-label="پیام" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="بنویس…" />
                <button className="btn btn-sm" disabled={!text.trim() || sending}>{sending ? '…' : 'بفرست'}</button>
              </form>
            )}
          </div>
        )}
      </section>

      {plan.is_organizer && plan.status === 'collecting' && (
        <div className="card mt-4 space-y-2">
          <p className="text-sm font-bold">✅ قطعی کردن قرار (فقط برگزارکننده)</p>
          {plan.slots.length === 0 ? (
            <p className="text-xs text-muted">برای قطعی کردن، اول از تب «🗓️ کِی» حداقل یک تاریخ و ساعت اضافه کن.</p>
          ) : (
            <>
              <select className="input" aria-label="وقت نهایی" value={cSlot} onChange={(e) => setCSlot(e.target.value)}>
                <option value="">— انتخاب وقت نهایی —</option>
                {plan.slots.map((s) => <option key={s.id} value={s.id}>{faDateTime(s.starts_at)} (✅ {faNum(s.yes)})</option>)}
              </select>
              <select className="input" aria-label="جای نهایی" value={cPlace} onChange={(e) => setCPlace(e.target.value)}>
                <option value="">— انتخاب جا (اختیاری) —</option>
                {plan.places.map((p) => <option key={p.id} value={p.id}>{p.name} ({faNum(p.votes)} رأی)</option>)}
              </select>
              <button className="btn w-full" disabled={!cSlot || busy} onClick={confirmPlan}>✅ قطعی کن و به همه خبر بده</button>
            </>
          )}
        </div>
      )}

      <button className="text-xs text-warn mt-6 w-full min-h-[44px]" disabled={busy}
        onClick={async () => { if (window.confirm(plan.is_organizer ? 'برنامه برای همه لغو شود؟' : 'از این برنامه بیرون بروی؟')) { if (await run(() => supabase.rpc('leave_outing_plan', { p_plan: plan.id }))) router.push('/out'); } }}>
        {plan.is_organizer ? 'لغو برنامه' : 'خروج از برنامه'}
      </button>
    </main>
  );
}
