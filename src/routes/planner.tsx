import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import {
  ArrowRight,
  Plus,
  Check,
  ArrowUp,
  ArrowDown,
  Trash2,
  MapPin,
  Car,
  TrainFront,
  Footprints,
  Pencil,
  Route as RouteIcon,
  LockKeyhole,
  LockKeyholeOpen,
  Search,
  Navigation,
  Wand2,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScienceMap, DAY_COLORS } from "@/components/trip/science-map";
import { SpotDetail } from "@/components/trip/spot-detail";
import { useTrip } from "@/components/trip/trip-context";
import {
  categories,
  companionLabels,
  dayCount,
  dayLabel,
  decodeShare,
  distanceKm,
  durationLabel,
  getSpot,
  hasCoords,
  isClosedOn,
  minutes,
  navUrl,
  optimizeOrder,
  pageHead,
  recommend,
  score,
  spots,
  timeLabel,
  timeline,
  transportLabels,
  type CategoryId,
} from "@/lib/trip";

export const Route = createFileRoute("/planner")({
  validateSearch: z.object({
    tab: z.string().optional(),
    field: z.string().optional(),
    t: z.string().optional(),
  }),
  head: () => pageHead("나의 여행 지도", "실제 지도 위에서 장소를 담고 동선과 시간을 다듬어 보세요."),
  component: Planner,
});

type Opt = "indoor" | "kids" | "open" | "program";
const OPTS: { id: Opt; label: string }[] = [
  { id: "open", label: "이날 운영" },
  { id: "indoor", label: "☔ 실내" },
  { id: "kids", label: "아이 추천" },
  { id: "program", label: "프로그램 진행 중" },
];

function Planner() {
  const trip = useTrip();
  const { prefs, setPrefs, days, setDays, activeDay, setActiveDay, ids, setIds, dayOf, addSpot, removeSpot, completed, ready } = trip;
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/planner" });
  const [selected, setSelected] = useState("");
  const [detail, setDetail] = useState("");
  const [locked, setLocked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CategoryId | "">("");
  const [opts, setOpts] = useState<Opt[]>([]);
  const [sort, setSort] = useState<"rec" | "near" | "name">("rec");
  const tab = search.tab === "timeline" ? "timeline" : "spots";
  const n = dayCount(prefs);
  const tl = timeline(ids, prefs, activeDay);

  // 공유 링크(#/planner?t=...)로 들어오면 일정 불러오기
  useEffect(() => {
    if (!ready || !search.t) return;
    const shared = decodeShare(search.t, prefs);
    navigate({ to: ".", search: { tab: "timeline" }, replace: true });
    if (!shared) {
      toast.error("공유 링크를 읽지 못했어요.");
      return;
    }
    const before = { prefs, days };
    setPrefs(shared.prefs);
    setDays(shared.days);
    setActiveDay(0);
    toast.success("공유받은 일정을 불러왔어요", {
      action: before.days.some((d) => d.length)
        ? { label: "내 일정으로 되돌리기", onClick: () => (setPrefs(before.prefs), setDays(before.days)) }
        : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, search.t]);

  const lastStop = ids.map(getSpot).filter((s) => s && hasCoords(s)).at(-1);
  const list = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const out = spots.filter((s) => {
      if (cat && s.cat !== cat) return false;
      if (search.field && !s.fields.includes(search.field)) return false;
      if (opts.includes("indoor") && !s.indoor) return false;
      if (opts.includes("kids") && !s.kids) return false;
      if (opts.includes("open") && isClosedOn(s, prefs, activeDay)) return false;
      if (opts.includes("program") && !s.programs.some((p) => !p.past)) return false;
      if (words.length) {
        const hay = [s.name, s.desc, s.district, s.address, categories[s.cat].label, ...s.fields, ...s.programs.map((p) => p.name + p.topic)]
          .join(" ")
          .toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    if (sort === "name") out.sort((a, b) => a.name.localeCompare(b.name, "ko"));
    else if (sort === "near" && lastStop)
      out.sort((a, b) => (distanceKm(lastStop, a) ?? 999) - (distanceKm(lastStop, b) ?? 999));
    else out.sort((a, b) => score(b, prefs) - score(a, prefs) || Number(b.visitable) - Number(a.visitable));
    return out;
  }, [q, cat, opts, sort, search.field, prefs, activeDay, lastStop]);

  const select = (id: string) => {
    setSelected(id);
    setDetail(id);
  };
  const move = (id: string, delta: number) => {
    const index = ids.indexOf(id);
    const other = ids[index + delta];
    if (!other || locked.includes(id) || locked.includes(other)) return;
    const copy = [...ids];
    copy[index] = other;
    copy[index + delta] = id;
    setIds(copy);
  };
  const moveDay = (id: string, to: number) => {
    setDays(days.map((d, i) => (i === activeDay ? d.filter((x) => x !== id) : i === to ? [...d, id] : d)));
    toast(`${getSpot(id)?.name} → ${to + 1}일차로 옮겼어요`, {
      action: { label: `${to + 1}일차 보기`, onClick: () => setActiveDay(to) },
    });
  };
  const optimize = () => {
    const before = ids;
    const free = ids.filter((id) => !locked.includes(id));
    const ordered = optimizeOrder(free);
    const next = ids.map((id) => (locked.includes(id) ? id : ordered.shift()!));
    const saved = tl.travel - timeline(next, prefs, activeDay).travel;
    setIds(next);
    toast(saved > 0 ? `이동시간을 ${durationLabel(saved)} 줄였어요` : "이미 효율적인 동선이에요", {
      action: saved > 0 ? { label: "되돌리기", onClick: () => setIds(before) } : undefined,
    });
  };
  const fillDay = () => {
    const rec = recommend(prefs);
    setDays(days.map((d, i) => (i === activeDay && !d.length ? rec[i] ?? [] : d)));
  };
  const LegIcon = prefs.transport === "public_transport" ? TrainFront : Car;
  const range =
    n > 1 ? `${dayLabel(prefs, 0)}–${dayLabel(prefs, n - 1)}` : prefs.date ? dayLabel(prefs, 0) : "날짜 미정";

  return (
    <main className="planner-page">
      <div className="planner-titlebar">
        <div>
          <h1>나의 과학 여행 지도</h1>
          <p>장소를 담으면 시간과 이동이 자동으로 계산돼요.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/trip-mode" className="btn btn-outline">
            여행 중 모드
          </Link>
          <Link to="/review" className="btn btn-primary">
            검토·저장·공유
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
      <div className="planner-layout">
        <section className="planner-panel" aria-label="여행 일정 패널">
          <div className="condition-summary">
            <div>
              <strong>
                {range} · {companionLabels[prefs.companion]} · {transportLabels[prefs.transport]}
              </strong>
              <small>
                {prefs.start}–{prefs.end} · {prefs.fields.join(" · ")}
              </small>
            </div>
            <Link to="/create">
              <Pencil size={12} />
              조건 수정
            </Link>
          </div>

          {n > 1 && (
            <div className="day-tabs" role="tablist" aria-label="여행 날짜">
              {days.map((d, i) => (
                <button
                  key={i}
                  role="tab"
                  aria-selected={i === activeDay}
                  className={i === activeDay ? "active" : ""}
                  onClick={() => setActiveDay(i)}
                  style={{ ["--day" as string]: DAY_COLORS[i % 3] }}
                >
                  <i />
                  {i + 1}일차 {dayLabel(prefs, i)} <span>{d.length}</span>
                </button>
              ))}
            </div>
          )}

          <div className="panel-tabs">
            <Link to="/planner" search={{ ...search, tab: "spots" }} className={tab === "spots" ? "active" : ""}>
              <MapPin size={15} />
              장소 둘러보기
            </Link>
            <Link to="/planner" search={{ ...search, tab: "timeline" }} className={tab === "timeline" ? "active" : ""}>
              <RouteIcon size={15} />
              {n > 1 ? `${activeDay + 1}일차 일정` : "나의 일정"} {ids.length}
            </Link>
          </div>

          {tab === "spots" ? (
            <>
              <div className="pl-search">
                <Search size={16} aria-hidden="true" />
                <label htmlFor="spot-q" className="sr-only">
                  장소 검색
                </label>
                <input
                  id="spot-q"
                  type="search"
                  placeholder="장소·프로그램 검색 (예: 공룡, 천문, 로봇)"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
              <div className="pl-chips" role="group" aria-label="분류">
                <button className={`chip ${!cat ? "on" : ""}`} aria-pressed={!cat} onClick={() => setCat("")}>
                  전체
                </button>
                {(Object.keys(categories) as CategoryId[]).map((k) => (
                  <button key={k} className={`chip ${cat === k ? "on" : ""}`} aria-pressed={cat === k} onClick={() => setCat(cat === k ? "" : k)}>
                    {categories[k].icon} {categories[k].label}
                  </button>
                ))}
              </div>
              <div className="pl-chips" role="group" aria-label="조건">
                {OPTS.map((o) => (
                  <button
                    key={o.id}
                    className={`chip ${opts.includes(o.id) ? "on" : ""}`}
                    aria-pressed={opts.includes(o.id)}
                    onClick={() => setOpts(opts.includes(o.id) ? opts.filter((x) => x !== o.id) : [...opts, o.id])}
                  >
                    {o.id === "open" ? `${dayLabel(prefs, activeDay)} 운영` : o.label}
                  </button>
                ))}
              </div>
              <div className="pl-meta">
                <span aria-live="polite">
                  {list.length}곳
                  {search.field && (
                    <button className="pl-clear" onClick={() => navigate({ to: ".", search: { tab } })}>
                      {search.field} ×
                    </button>
                  )}
                </span>
                <label>
                  <span className="sr-only">정렬</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                    <option value="rec">나에게 맞는 순</option>
                    <option value="near" disabled={!lastStop}>
                      마지막 장소에서 가까운 순
                    </option>
                    <option value="name">이름순</option>
                  </select>
                </label>
              </div>
              <div className="spot-list">
                {list.map((spot) => {
                  const d = dayOf(spot.id);
                  const closed = isClosedOn(spot, prefs, activeDay);
                  const live = spot.programs.filter((p) => !p.past).length;
                  const dist = lastStop && d < 0 ? distanceKm(lastStop, spot) : null;
                  return (
                    <article id={`spot-${spot.id}`} key={spot.id} className={`spot-card ${selected === spot.id ? "is-selected" : ""}`}>
                      <div className="spot-card-top">
                        <button className="spot-card-art" aria-label={`${spot.name} 상세 보기`} onClick={() => select(spot.id)}>
                          <span aria-hidden="true">{categories[spot.cat].icon}</span>
                        </button>
                        <div>
                          <h3>
                            <button className="pl-title" onClick={() => select(spot.id)}>
                              {spot.name}
                            </button>
                          </h3>
                          <p className="pl-desc">{spot.desc}</p>
                          <div className="tag-row">
                            <span>{categories[spot.cat].label}</span>
                            <span>{durationLabel(spot.stay)}</span>
                            {spot.kids && <span>아이 추천</span>}
                            {live > 0 && <span>프로그램 {live}</span>}
                            {closed && <span className="tag-warn">이날 휴관</span>}
                            {!hasCoords(spot) && <span className="tag-warn">위치 확인 필요</span>}
                          </div>
                        </div>
                      </div>
                      <div className="spot-card-info">
                        <span>🕘 {spot.alwaysOpen ? "상시 개방" : spot.hoursText || "운영시간 확인 필요"}</span>
                        {dist !== null && <span>📍 마지막 장소에서 {dist.toFixed(1)}km</span>}
                      </div>
                      <div className="spot-card-actions">
                        <button className="text-xs flex gap-1 items-center" onClick={() => select(spot.id)}>
                          상세 보기
                          <ArrowRight size={11} />
                        </button>
                        {d >= 0 ? (
                          <button className="btn btn-outline" onClick={() => removeSpot(spot.id)} aria-label={`${spot.name} ${d + 1}일차 일정에서 빼기`}>
                            <Check size={12} />
                            {n > 1 ? `${d + 1}일차에 담김` : "담김"}
                          </button>
                        ) : (
                          <button className="btn btn-primary" onClick={() => addSpot(spot.id)}>
                            <Plus size={12} />
                            {n > 1 ? `${activeDay + 1}일차에 추가` : "일정에 추가"}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
                {!list.length && (
                  <div className="empty-state small">
                    <p>조건에 맞는 장소가 없어요.</p>
                    <button className="btn btn-outline" onClick={() => (setQ(""), setCat(""), setOpts([]))}>
                      필터 초기화
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="timeline">
              <div className="timeline-end tl-startrow">
                <label htmlFor="day-start">출발</label>
                <input
                  id="day-start"
                  type="time"
                  step={900}
                  value={prefs.start}
                  onChange={(e) => e.target.value && setPrefs({ ...prefs, start: e.target.value })}
                />
                {ids.length > 2 && (
                  <button className="btn btn-outline tl-opt" onClick={optimize}>
                    <Wand2 size={14} /> 동선 최적화
                  </button>
                )}
              </div>
              {tl.rows.map((r, index) => {
                const id = r.spot.id;
                return (
                  <div key={id}>
                    {r.leg && (
                      <div className="timeline-transport">
                        {r.leg.mode === "도보" ? <Footprints size={12} /> : <LegIcon size={12} />}
                        {r.leg.min === null
                          ? "이동시간 확인 필요"
                          : `${r.leg.mode} 약 ${durationLabel(r.leg.min)} · ${r.leg.km?.toFixed(1)}km`}
                      </div>
                    )}
                    <article
                      id={`spot-${id}`}
                      className={`timeline-card ${selected === id ? "is-selected" : ""}`}
                      style={{ ["--day" as string]: DAY_COLORS[activeDay % 3] }}
                      draggable={!locked.includes(id)}
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const from = e.dataTransfer.getData("text/plain");
                        if (from === id || locked.includes(from) || locked.includes(id) || !ids.includes(from)) return;
                        const rest = ids.filter((x) => x !== from);
                        rest.splice(rest.indexOf(id), 0, from);
                        setIds(rest);
                      }}
                    >
                      <span className="tl-num">{index + 1}</span>
                      <button className="text-left w-full" onClick={() => select(id)}>
                        <span className="time">
                          {timeLabel(r.start)}–{timeLabel(r.end)}
                        </span>
                        <h3>
                          {categories[r.spot.cat].icon} {r.spot.name}
                        </h3>
                        <p>
                          {categories[r.spot.cat].label} · {durationLabel(r.spot.stay)} 머무름
                        </p>
                      </button>
                      {r.warnings.map((w) => (
                        <p key={w} className="tl-warn">
                          <AlertTriangle size={13} /> {w}
                        </p>
                      ))}
                      <div className="timeline-actions">
                        <button className="icon-btn" aria-label={`${r.spot.name} 위로 이동`} disabled={index === 0 || locked.includes(id)} onClick={() => move(id, -1)}>
                          <ArrowUp size={15} />
                        </button>
                        <button
                          className="icon-btn"
                          aria-label={`${r.spot.name} 아래로 이동`}
                          disabled={index === ids.length - 1 || locked.includes(id)}
                          onClick={() => move(id, 1)}
                        >
                          <ArrowDown size={15} />
                        </button>
                        <button
                          className="icon-btn"
                          aria-label={`${r.spot.name} 순서 ${locked.includes(id) ? "고정 해제" : "고정"}`}
                          title="순서 고정"
                          onClick={() => setLocked(locked.includes(id) ? locked.filter((x) => x !== id) : [...locked, id])}
                        >
                          {locked.includes(id) ? <LockKeyhole size={15} /> : <LockKeyholeOpen size={15} />}
                        </button>
                        {n > 1 && (
                          <select
                            aria-label={`${r.spot.name} 다른 날로 옮기기`}
                            value=""
                            onChange={(e) => e.target.value !== "" && moveDay(id, Number(e.target.value))}
                          >
                            <option value="">다른 날로…</option>
                            {days.map((_, i) =>
                              i === activeDay ? null : (
                                <option key={i} value={i}>
                                  {i + 1}일차로
                                </option>
                              ),
                            )}
                          </select>
                        )}
                        <a className="icon-btn" href={navUrl(r.spot)} target="_blank" rel="noopener noreferrer" aria-label={`${r.spot.name} 길찾기`}>
                          <Navigation size={15} />
                        </a>
                        <button className="icon-btn" aria-label={`${r.spot.name} 삭제`} disabled={locked.includes(id)} onClick={() => removeSpot(id)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </article>
                  </div>
                );
              })}
              {ids.length > 0 && (
                <div className={`timeline-end ${tl.free < 0 ? "text-destructive" : ""}`}>
                  {timeLabel(tl.finish)} 일정 끝 ·{" "}
                  {tl.free >= 0
                    ? `마무리(${prefs.end})까지 ${durationLabel(tl.free)} 여유`
                    : `마무리(${prefs.end})보다 ${durationLabel(-tl.free)} 늦어요 — 장소를 빼거나 다른 날로 옮겨 보세요`}
                </div>
              )}
              {!ids.length && (
                <div className="empty-state small">
                  <p>
                    {n > 1 ? `${activeDay + 1}일차` : "일정"}이 비어 있어요.
                    <br />
                    장소를 직접 담거나 추천으로 채워 보세요.
                  </p>
                  <button className="btn btn-primary" onClick={fillDay} disabled={!prefs.date}>
                    <Sparkles size={14} /> 추천으로 채우기
                  </button>
                  {!prefs.date && <small>추천을 받으려면 먼저 날짜를 정해 주세요.</small>}
                </div>
              )}
              <Link to="/planner" search={{ ...search, tab: "spots" }} className="btn btn-outline w-full">
                <Plus size={14} />
                장소 더 담기
              </Link>
            </div>
          )}
        </section>
        <div className="planner-map">
          <ScienceMap selected={selected} days={days} activeDay={activeDay} completed={completed} onSelect={select} />
          <div className="stats-bar">
            <div>
              <small>{n > 1 ? `${activeDay + 1}일차 장소` : "여행 장소"}</small>
              <strong>{ids.length}곳</strong>
            </div>
            <div>
              <small>이동시간(추정)</small>
              <strong>{durationLabel(tl.travel)}</strong>
            </div>
            <div>
              <small>도보거리</small>
              <strong>{tl.walking}km</strong>
            </div>
            <div>
              <small>일정 여유</small>
              <strong className={tl.free < 0 ? "text-destructive" : ""}>
                {tl.free < 0 ? `-${durationLabel(-tl.free)}` : durationLabel(Math.max(0, minutes(prefs.end) - tl.finish))}
              </strong>
            </div>
          </div>
        </div>
      </div>
      <Dialog
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setDetail("");
        }}
      >
        <DialogContent className="detail-dialog">
          <DialogTitle className="sr-only">장소 상세 정보</DialogTitle>
          <DialogDescription className="sr-only">운영시간, 프로그램, 현장 미션을 확인하고 일정에 담아요.</DialogDescription>
          {detail && <SpotDetail id={detail} onDone={() => setDetail("")} />}
        </DialogContent>
      </Dialog>
    </main>
  );
}
