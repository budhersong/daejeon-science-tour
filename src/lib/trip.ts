import data from "@/data/places.json";

/* ------------------------------------------------------------------
 * 장소 데이터 — data/bread_science(조사 자료)에서 scripts/build_data.py 로 생성
 * ------------------------------------------------------------------ */
export type Program = {
  id: string;
  name: string;
  topic: string;
  group: string;
  status: string;
  eligibility: string;
  price: string;
  start: string;
  end: string;
  schedule: string;
  note: string;
  url: string;
  past: boolean;
};
export type CategoryId =
  | "science"
  | "space"
  | "nature"
  | "lab"
  | "edu"
  | "exp"
  | "bread"
  | "art"
  | "night";
export type Spot = {
  id: string;
  name: string;
  cat: CategoryId;
  fields: string[];
  district: string;
  address: string;
  lat: number | null;
  lng: number | null;
  stay: number;
  hoursText: string;
  open: string | null;
  close: string | null;
  closed: number[];
  alwaysOpen: boolean;
  indoor: boolean;
  kids: boolean;
  fee: string;
  access: string;
  visitable: boolean;
  verified: boolean;
  desc: string;
  question: string;
  url: string;
  nearestAnchor: { id: string; m: number } | null;
  programs: Program[];
  anchor?: boolean;
};

export const dataAsOf: string = data.asOf;
export const spots: Spot[] = data.places as Spot[];
const byId = new Map(spots.map((s) => [s.id, s]));
export const getSpot = (id: string) => byId.get(id);

export const categories: Record<CategoryId, { label: string; icon: string }> = {
  science: { label: "과학관·박물관", icon: "🔬" },
  space: { label: "천문·우주", icon: "🔭" },
  exp: { label: "체험·실험", icon: "🧪" },
  nature: { label: "자연·생태", icon: "🌿" },
  lab: { label: "연구소 견학", icon: "🛰️" },
  edu: { label: "과학교실", icon: "📚" },
  bread: { label: "성심당 빵지순례", icon: "🥐" },
  art: { label: "문화·예술", icon: "🎨" },
  night: { label: "야경", icon: "🌉" },
};

export const dataNotice =
  "운영시간·예약 조건은 바뀔 수 있어요. 방문 전 공식 안내 링크에서 꼭 확인해 주세요.";

/* ------------------------------------------------------------------ */
export const companionLabels: Record<string, string> = {
  family: "가족",
  couple: "커플",
  group: "과학 매니아 그룹",
  solo: "혼자 여행",
};
export const transportLabels: Record<string, string> = {
  car: "자차",
  public_transport: "대중교통",
  either: "상관없음",
};
export const durations = ["당일", "1박 2일", "2박 3일"] as const;
export const fieldOptions = [
  "우주",
  "AI·로봇",
  "생명과학",
  "물리·에너지",
  "자연·환경",
  "지질·화석",
  "과학기술의 역사",
  "아직 잘 모르겠음",
];

export type Preferences = {
  date: string;
  duration: string;
  companion: string;
  people: number;
  transport: string;
  start: string;
  end: string;
  fields: string[];
  styles: string[];
  walking: string;
  childAge: string;
  difficulty: string;
  bread: boolean;
};
export const initialPreferences: Preferences = {
  date: "",
  duration: "당일",
  companion: "family",
  people: 3,
  transport: "car",
  start: "09:30",
  end: "18:00",
  fields: ["우주", "생명과학"],
  styles: ["직접 체험하기"],
  walking: "가볍게 걷기",
  childAge: "8",
  difficulty: "일반",
  bread: true,
};

/* ------------------------------------------------------------------
 * 시간·거리 계산
 * ------------------------------------------------------------------ */
export function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}
export function timeLabel(value: number) {
  const v = Math.round(value);
  return `${String(Math.floor(v / 60) % 24).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
}
export function durationLabel(m: number) {
  if (m < 60) return `${m}분`;
  return `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`;
}
export function dayCount(prefs: Pick<Preferences, "duration">) {
  return prefs.duration === "2박 3일" ? 3 : prefs.duration === "1박 2일" ? 2 : 1;
}
const WD = ["일", "월", "화", "수", "목", "금", "토"];
export function dayDate(prefs: Pick<Preferences, "date">, day: number) {
  if (!prefs.date) return null;
  const d = new Date(`${prefs.date}T00:00:00`);
  d.setDate(d.getDate() + day);
  return d;
}
export function dayLabel(prefs: Pick<Preferences, "date">, day: number) {
  const d = dayDate(prefs, day);
  return d ? `${d.getMonth() + 1}/${d.getDate()}(${WD[d.getDay()]})` : `${day + 1}일차`;
}
export function weekdayName(n: number) {
  return WD[n];
}
export function isClosedOn(spot: Spot, prefs: Pick<Preferences, "date">, day: number) {
  const d = dayDate(prefs, day);
  return !!d && spot.closed.includes(d.getDay());
}
export function hasCoords(s: Spot): s is Spot & { lat: number; lng: number } {
  return s.lat !== null && s.lng !== null;
}
export function distanceKm(a: Spot, b: Spot) {
  if (!hasCoords(a) || !hasCoords(b)) return null;
  const r = Math.PI / 180;
  const dLa = (b.lat - a.lat) * r;
  const dLo = (b.lng - a.lng) * r;
  const x =
    Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
}
export type Leg = { min: number | null; km: number | null; mode: "도보" | "자차" | "대중교통" };
/** 직선거리 기반 추정: 도로 보정 1.35배 · 자차 28km/h + 주차 8분 · 대중교통 16km/h + 대기 12분 · 0.9km 미만 도보 */
export function travel(a: Spot, b: Spot, transport: string): Leg {
  const straight = distanceKm(a, b);
  const pt = transport === "public_transport";
  if (straight === null) return { min: null, km: null, mode: pt ? "대중교통" : "자차" };
  const km = straight * 1.35;
  if (km < 0.9) return { min: Math.max(5, Math.ceil(((km / 4) * 60) / 5) * 5), km, mode: "도보" };
  const raw = pt ? (km / 16) * 60 + 12 : (km / 28) * 60 + 8;
  return { min: Math.ceil(raw / 5) * 5, km, mode: pt ? "대중교통" : "자차" };
}

export type Row = {
  spot: Spot;
  leg: Leg | null;
  arrive: number;
  start: number;
  end: number;
  warnings: string[];
};
export function timeline(ids: string[], prefs: Preferences, day = 0) {
  let t = minutes(prefs.start);
  let prev: Spot | null = null;
  let travelSum = 0;
  let activity = 0;
  let walkKm = 0;
  const rows: Row[] = [];
  for (const id of ids) {
    const spot = getSpot(id);
    if (!spot) continue;
    const warnings: string[] = [];
    let leg: Leg | null = null;
    if (prev) {
      leg = travel(prev, spot, prefs.transport);
      if (leg.min === null) warnings.push("위치 정보가 없어 이동시간을 계산하지 못했어요");
      else {
        t += leg.min;
        travelSum += leg.min;
        if (leg.mode === "도보" && leg.km) walkKm += leg.km;
      }
    }
    const arrive = t;
    if (spot.open && t < minutes(spot.open)) {
      warnings.push(`개장(${spot.open})까지 ${durationLabel(minutes(spot.open) - t)} 기다려요`);
      t = minutes(spot.open);
    }
    const start = t;
    t += spot.stay;
    activity += spot.stay;
    if (isClosedOn(spot, prefs, day)) {
      const d = dayDate(prefs, day)!;
      warnings.unshift(`${WD[d.getDay()]}요일은 정기 휴관일이에요`);
    } else if (spot.close && t > minutes(spot.close)) {
      warnings.push(`마감(${spot.close}) 이후까지 머무르는 일정이에요`);
    }
    if (!spot.open && !spot.alwaysOpen && !spot.anchor)
      warnings.push("운영시간 정보가 없어요. 방문 전 확인해 주세요");
    if (spot.cat === "night" && start < 17 * 60) warnings.push("해가 진 뒤 방문하면 더 좋아요");
    rows.push({ spot, leg, arrive, start, end: t, warnings });
    prev = spot;
  }
  const finish = t;
  return {
    rows,
    finish,
    travel: travelSum,
    activity,
    walking: walkKm.toFixed(1),
    free: minutes(prefs.end) - finish,
  };
}
/** 초안의 totals()와 같은 모양 — 하루 일정 요약 */
export function totals(ids: string[], prefs: Preferences, day = 0) {
  const t = timeline(ids, prefs, day);
  return { activity: t.activity, travel: t.travel, walking: t.walking, free: t.free };
}

/* ------------------------------------------------------------------
 * 입력 검증 (3단계)
 * ------------------------------------------------------------------ */
export const createSteps = ["날짜·시간", "누구와·어떻게", "관심 분야"];
export function validateStep(step: number, prefs: Preferences) {
  if (step === 0 && !prefs.date) return "여행 날짜를 선택해주세요.";
  if (step === 0 && minutes(prefs.start) >= minutes(prefs.end))
    return "종료 시간은 시작 시간보다 늦어야 해요.";
  if (step === 1 && !prefs.companion) return "동행자 유형을 선택해주세요.";
  if (step === 1 && !prefs.transport) return "이동수단을 선택해주세요.";
  if (step === 2 && !prefs.fields.length) return "관심 분야를 하나 이상 골라주세요.";
  return "";
}

/* ------------------------------------------------------------------
 * 추천 일정
 * ------------------------------------------------------------------ */
export function canAutoPlan(s: Spot) {
  return s.visitable && hasCoords(s) && !s.anchor && (!!s.open || s.alwaysOpen);
}
export function score(s: Spot, prefs: Preferences) {
  const unsure = prefs.fields.includes("아직 잘 모르겠음");
  let v = s.fields.filter((f) => prefs.fields.includes(f)).length * 6;
  if (unsure && (s.cat === "science" || s.cat === "space")) v += 6;
  if (prefs.companion === "family" && s.kids) v += 4;
  if ((prefs.companion === "group" || prefs.difficulty === "심화") && (s.cat === "lab" || s.cat === "space"))
    v += 3;
  if (prefs.companion === "couple" && (s.cat === "night" || s.cat === "art")) v += 3;
  if (prefs.styles.includes("휴식 중심") && s.cat === "nature") v += 3;
  if (prefs.styles.includes("직접 체험하기") && s.cat === "exp") v += 2;
  if (prefs.styles.includes("아이 교육 중심") && s.kids) v += 2;
  if (s.verified) v += 1;
  if (s.id === "F01") v += 3;
  return v;
}
export function optimizeOrder(ids: string[]) {
  const night = ids.filter((id) => getSpot(id)?.cat === "night");
  const rest = ids.filter((id) => getSpot(id)?.cat !== "night");
  if (rest.length < 3) return [...rest, ...night];
  const out = [rest.shift()!];
  while (rest.length) {
    const cur = getSpot(out[out.length - 1]!)!;
    rest.sort((a, b) => (distanceKm(cur, getSpot(a)!) ?? 99) - (distanceKm(cur, getSpot(b)!) ?? 99));
    out.push(rest.shift()!);
  }
  return [...out, ...night];
}
/** 점심 무렵(12시 전후) 동선에서 가장 가까운 성심당을 끼워 넣어요 */
export function withBreadStop(ids: string[], prefs: Preferences, day: number) {
  const clean = ids.filter((id) => !getSpot(id)?.anchor);
  if (!clean.length) return clean;
  const tl = timeline(clean, prefs, day);
  let at = tl.rows.findIndex((r) => r.end >= 12 * 60);
  if (at < 0) at = tl.rows.length - 1;
  const base = tl.rows[at]!.spot;
  const anchors = spots.filter((s) => s.anchor);
  const best = anchors.sort((a, b) => (distanceKm(base, a) ?? 99) - (distanceKm(base, b) ?? 99))[0];
  if (!best) return clean;
  const out = [...clean];
  out.splice(at + 1, 0, best.id);
  return out;
}
export function recommend(prefs: Preferences): string[][] {
  const used = new Set<string>();
  const n = dayCount(prefs);
  const budget = minutes(prefs.end) - minutes(prefs.start) - (prefs.bread ? 70 : 40);
  return Array.from({ length: n }, (_, day) => {
    const pool = spots
      .filter((s) => canAutoPlan(s) && !used.has(s.id) && !isClosedOn(s, prefs, day))
      .map((s) => ({ s, v: score(s, prefs) }))
      .filter((o) => o.v > 0)
      .sort((a, b) => b.v - a.v);
    if (!pool.length) return [];
    const first = pool[0]!.s;
    const pick = [first];
    used.add(first.id);
    let load = first.stay;
    let cands = pool.slice(1).map((o) => o.s);
    const maxStops = prefs.companion === "family" || prefs.walking === "가볍게 걷기" ? 4 : 5;
    while (cands.length && pick.length < maxStops) {
      const last = pick[pick.length - 1]!;
      const val = (c: Spot) => (distanceKm(last, c) ?? 99) - score(c, prefs) * 0.5;
      cands.sort((a, b) => val(a) - val(b));
      const next = cands.find(
        (c) => load + c.stay + (travel(last, c, prefs.transport).min ?? 30) <= budget,
      );
      if (!next) break;
      load += next.stay + (travel(last, next, prefs.transport).min ?? 30);
      pick.push(next);
      used.add(next.id);
      cands = cands.filter((c) => c !== next);
    }
    const ordered = optimizeOrder(pick.map((p) => p.id));
    return prefs.bread ? withBreadStop(ordered, prefs, day) : ordered;
  });
}

/* ------------------------------------------------------------------
 * 공유 링크 · 텍스트
 * ------------------------------------------------------------------ */
export type SharePayload = { prefs: Preferences; days: string[][] };
export function encodeShare(p: SharePayload) {
  const o = {
    d: p.prefs.date,
    u: p.prefs.duration,
    c: p.prefs.companion,
    t: p.prefs.transport,
    s: p.prefs.start,
    e: p.prefs.end,
    p: p.days.map((d) => d.join(".")),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeShare(code: string, base: Preferences): SharePayload | null {
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    const days: string[][] = (o.p as string[]).map((d) => (d ? d.split(".").filter((id) => byId.has(id)) : []));
    return {
      prefs: { ...base, date: o.d ?? "", duration: o.u ?? "당일", companion: o.c ?? base.companion, transport: o.t ?? base.transport, start: o.s ?? base.start, end: o.e ?? base.end },
      days,
    };
  } catch {
    return null;
  }
}
export function tripText(name: string, prefs: Preferences, days: string[][]) {
  return [
    `🔭 ${name}`,
    ...days.map((ids, i) => {
      const tl = timeline(ids, prefs, i);
      return `\n[${i + 1}일차 ${dayLabel(prefs, i)}]\n${
        tl.rows.map((r, k) => `${k + 1}. ${timeLabel(r.start)}–${timeLabel(r.end)} ${r.spot.name}`).join("\n") || "(비어 있음)"
      }`;
    }),
  ].join("\n");
}
export function navUrl(s: Spot) {
  if (!hasCoords(s)) return `https://map.kakao.com/?q=${encodeURIComponent(s.address || s.name)}`;
  return `https://map.kakao.com/link/to/${encodeURIComponent(s.name)},${s.lat},${s.lng}`;
}
/** 예약·신청이 필요한 진행 중 프로그램 */
export function reservationPrograms(s: Spot) {
  return s.programs.filter(
    (p) => !p.past && /예약|접수|신청|모집|회차/.test(p.status + p.group + p.note),
  );
}

export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | 대전과한여행` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | 대전과한여행` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
