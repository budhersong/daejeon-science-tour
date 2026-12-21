import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Sparkles, ArrowRight, PartyPopper, Navigation, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { ScienceMap } from "@/components/trip/science-map";
import { PageHeading } from "@/components/trip/layout";
import { useTrip } from "@/components/trip/trip-context";
import { categories, dayCount, dayLabel, durationLabel, navUrl, pageHead, timeLabel, timeline, travel } from "@/lib/trip";

export const Route = createFileRoute("/trip-mode")({
  head: () => pageHead("여행 중 모드", "지금 갈 곳과 다음 이동에 집중하는 가벼운 여행 화면."),
  component: TripMode,
});

function TripMode() {
  const { prefs, days, ids, activeDay, setActiveDay, completed, setCompleted, notes, setNote } = useTrip();
  const tl = timeline(ids, prefs, activeDay);
  const idx = tl.rows.findIndex((r) => !completed.includes(r.spot.id));
  const row = idx >= 0 ? tl.rows[idx] : null;
  const nextRow = idx >= 0 ? tl.rows[idx + 1] : null;
  const leg = row && nextRow ? travel(row.spot, nextRow.spot, prefs.transport) : null;
  const done = tl.rows.filter((r) => completed.includes(r.spot.id)).length;
  const n = dayCount(prefs);
  return (
    <main className="page-container">
      <PageHeading
        eyebrow={n > 1 ? `여행 중 · ${activeDay + 1}일차 ${dayLabel(prefs, activeDay)}` : "호기심과 함께, 여행 중"}
        title={row ? "지금 이 순간의 발견에 집중해요." : ids.length ? "오늘의 탐험을 마쳤어요!" : "오늘 일정이 비어 있어요."}
        text="도착하면 미션을 풀고, 다 보면 ‘다음 장소로’를 눌러 주세요. 길찾기는 카카오맵으로 열려요."
      />
      {n > 1 && (
        <div className="day-tabs mb-4" role="tablist" aria-label="여행 날짜">
          {days.map((d, i) => (
            <button key={i} role="tab" aria-selected={i === activeDay} className={i === activeDay ? "active" : ""} onClick={() => setActiveDay(i)}>
              {i + 1}일차 {dayLabel(prefs, i)} <span>{d.length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="trip-layout">
        <ScienceMap days={days} activeDay={activeDay} selected={row?.spot.id ?? ""} completed={completed} showAll={false} />
        <section className="trip-current">
          <div className="trip-metadata">
            <span>
              {done} / {ids.length} 완료
            </span>
            <span>마무리 {prefs.end}</span>
          </div>
          <div className="trip-progress">
            <div style={{ width: `${ids.length ? (done / ids.length) * 100 : 0}%` }} />
          </div>
          {row ? (
            <>
              <span className="hero-badge mt-4">
                {idx + 1}번째 · {timeLabel(row.start)}–{timeLabel(row.end)}
              </span>
              <h2>
                {categories[row.spot.cat].icon} {row.spot.name}
              </h2>
              <p>{row.spot.desc}</p>
              <a href={navUrl(row.spot)} target="_blank" rel="noopener noreferrer" className="btn btn-outline w-full mt-3">
                <Navigation size={16} /> 여기로 길찾기
              </a>
              <div className="review-stats">
                <div>
                  <small>머무는 시간</small>
                  <strong>{durationLabel(row.spot.stay)}</strong>
                </div>
                <div>
                  <small>다음 이동</small>
                  <strong>{nextRow ? (leg?.min != null ? `${leg.mode} ${durationLabel(leg.min)}` : "확인 필요") : "마지막 장소"}</strong>
                </div>
              </div>
              <div className="mission-box">
                <h3 className="flex items-center gap-2">
                  <Sparkles size={14} />
                  현장 미션
                </h3>
                <p>{row.spot.question || "관찰한 현상을 한 문장으로 기록해보세요."}</p>
              </div>
              <label htmlFor="trip-note" className="field-label">
                나의 발견 메모 <small>(자동 저장)</small>
              </label>
              <textarea
                id="trip-note"
                placeholder="어떤 새로운 발견을 했나요?"
                value={notes[row.spot.id] ?? ""}
                onChange={(e) => setNote(row.spot.id, e.target.value)}
              />
              <button
                className="btn btn-primary"
                onClick={() => {
                  const id = row.spot.id;
                  setCompleted([...completed, id]);
                  toast.success(nextRow ? `다음은 ${nextRow.spot.name}!` : "오늘의 탐험 완료!", {
                    action: { label: "되돌리기", onClick: () => setCompleted(completed.filter((x) => x !== id)) },
                  });
                }}
              >
                <Check size={16} />
                {nextRow ? "다 봤어요 · 다음 장소로" : "다 봤어요 · 오늘 마무리"}
              </button>
            </>
          ) : (
            <div className="text-center py-10">
              <PartyPopper size={45} className="mx-auto text-primary mb-5" />
              <h2>{ids.length ? "새로운 발견을 담았나요?" : "먼저 일정을 만들어 주세요."}</h2>
              {tl.rows.some((r) => notes[r.spot.id]) && (
                <ul className="tm-notes">
                  {tl.rows
                    .filter((r) => notes[r.spot.id])
                    .map((r) => (
                      <li key={r.spot.id}>
                        <strong>{r.spot.name}</strong> {notes[r.spot.id]}
                      </li>
                    ))}
                </ul>
              )}
              {ids.length > 0 && (
                <button className="btn btn-outline mt-6" onClick={() => setCompleted(completed.filter((id) => !ids.includes(id)))}>
                  <Undo2 size={15} /> 처음부터 다시
                </button>
              )}
            </div>
          )}
          <Link to="/planner" search={{ tab: "timeline" }} className="text-link">
            여행 일정 변경하기
            <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </main>
  );
}
