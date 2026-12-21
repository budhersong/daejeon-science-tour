import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  dayCount,
  getSpot,
  initialPreferences,
  isClosedOn,
  timeline,
  durationLabel,
  type Preferences,
} from "@/lib/trip";

export type SavedTrip = {
  id: string;
  name: string;
  days: string[][];
  prefs: Preferences;
  savedAt: string;
};
type TripState = {
  ready: boolean;
  prefs: Preferences;
  setPrefs: (prefs: Preferences) => void;
  days: string[][];
  setDays: (days: string[][]) => void;
  activeDay: number;
  setActiveDay: (d: number) => void;
  /** 지금 보고 있는 날의 일정 (초안의 ids와 같은 역할) */
  ids: string[];
  setIds: (ids: string[]) => void;
  dayOf: (id: string) => number;
  addSpot: (id: string, day?: number) => void;
  removeSpot: (id: string) => void;
  saved: SavedTrip[];
  setSaved: (saved: SavedTrip[]) => void;
  completed: string[];
  setCompleted: (ids: string[]) => void;
  notes: Record<string, string>;
  setNote: (id: string, text: string) => void;
};
const TripContext = createContext<TripState | null>(null);
const KEY = "djgh-trip-v2";

function fitDays(days: string[][], n: number) {
  const out = days.slice(0, n).map((d) => [...d]);
  while (out.length < n) out.push([]);
  // 줄어든 날의 장소는 마지막 날로 옮겨요
  days.slice(n).forEach((d) => out[n - 1]!.push(...d.filter((id) => !out.flat().includes(id))));
  return out;
}

export function TripProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefsRaw] = useState(initialPreferences);
  const [days, setDaysRaw] = useState<string[][]>([[]]);
  const [activeDay, setActiveDayRaw] = useState(0);
  const [saved, setSaved] = useState<SavedTrip[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});

  // 새로고침해도 남도록 브라우저에 보관 (서버 렌더와 어긋나지 않게 마운트 후 읽기)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        const p = { ...initialPreferences, ...s.prefs };
        setPrefsRaw(p);
        setDaysRaw(fitDays(s.days ?? [[]], dayCount(p)));
        setSaved(s.saved ?? []);
        setCompleted(s.completed ?? []);
        setNotes(s.notes ?? {});
      }
    } catch {
      /* 저장 내용이 깨졌으면 새로 시작 */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ prefs, days, saved, completed, notes }));
    } catch {
      /* 저장 공간 부족 등은 무시 */
    }
  }, [ready, prefs, days, saved, completed, notes]);

  const daysRef = useRef(days);
  daysRef.current = days;

  const value = useMemo<TripState>(() => {
    const n = dayCount(prefs);
    const day = Math.min(activeDay, n - 1);
    const setDays = (d: string[][]) => setDaysRaw(fitDays(d, n));
    const dayOf = (id: string) => days.findIndex((d) => d.includes(id));
    return {
      ready,
      prefs,
      setPrefs: (p) => {
        setPrefsRaw(p);
        setDaysRaw((d) => fitDays(d, dayCount(p)));
      },
      days,
      setDays,
      activeDay: day,
      setActiveDay: setActiveDayRaw,
      ids: days[day] ?? [],
      setIds: (ids) => setDays(days.map((d, i) => (i === day ? ids : d))),
      dayOf,
      addSpot: (id, target = day) => {
        const spot = getSpot(id);
        if (!spot || dayOf(id) >= 0) return;
        const before = timeline(days[target] ?? [], prefs, target);
        const next = days.map((d, i) => (i === target ? [...d, id] : d));
        const after = timeline(next[target] ?? [], prefs, target);
        setDays(next);
        const added = after.travel - before.travel;
        toast.success(`${spot.name} → ${target + 1}일차에 담았어요`, {
          description:
            (isClosedOn(spot, prefs, target) ? "⚠ 이날은 휴관일이에요. " : "") +
            `이동 +${added}분 · 일정 여유 ${after.free >= 0 ? durationLabel(after.free) : `${durationLabel(-after.free)} 초과`}`,
          action: { label: "되돌리기", onClick: () => setDaysRaw(daysRef.current.map((d) => d.filter((x) => x !== id))) },
        });
      },
      removeSpot: (id) => {
        const d = dayOf(id);
        if (d < 0) return;
        const k = days[d]!.indexOf(id);
        setDays(days.map((list) => list.filter((x) => x !== id)));
        toast(`${getSpot(id)?.name}을(를) 일정에서 뺐어요`, {
          action: {
            label: "되돌리기",
            onClick: () =>
              setDaysRaw(
                daysRef.current.map((list, i) =>
                  i === d ? [...list.slice(0, k), id, ...list.slice(k)] : list,
                ),
              ),
          },
        });
      },
      saved,
      setSaved,
      completed,
      setCompleted,
      notes,
      setNote: (id, text) => setNotes((n) => ({ ...n, [id]: text })),
    };
  }, [ready, prefs, days, activeDay, saved, completed, notes]);

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}
export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error("TripProvider required");
  return ctx;
}
