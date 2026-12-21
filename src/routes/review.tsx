import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ArrowLeft, Bookmark, Info, Share2, Copy, Printer, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { shareTrip } from "@/lib/share";
import { PageHeading } from "@/components/trip/layout";
import { useTrip } from "@/components/trip/trip-context";
import {
  companionLabels,
  dayLabel,
  durationLabel,
  pageHead,
  reservationPrograms,
  timeLabel,
  timeline,
  transportLabels,
  tripText,
} from "@/lib/trip";

export const Route = createFileRoute("/review")({
  head: () => pageHead("여행 일정 검토", "출발 전 예약이 필요한 곳과 휴관일, 시간 여유를 한눈에 확인하세요."),
  component: Review,
});

function Review() {
  const { prefs, days, saved, setSaved } = useTrip();
  const [name, setName] = useState("호기심을 따라 떠나는 과학 여행");
  const navigate = useNavigate();
  const tls = days.map((ids, i) => timeline(ids, prefs, i));
  const all = tls.flatMap((t) => t.rows);
  const sum = (k: "travel" | "activity") => tls.reduce((a, t) => a + t[k], 0);
  const checks = all.flatMap((r, i) => {
    const out: { key: string; text: string; url?: string }[] = [];
    r.warnings
      .filter((w) => w.includes("휴관") || w.includes("마감") || w.includes("운영시간"))
      .forEach((w) => out.push({ key: `${i}-${w}`, text: `${r.spot.name}: ${w}` }));
    reservationPrograms(r.spot).forEach((p) =>
      out.push({ key: `${i}-${p.id}`, text: `${r.spot.name} · ${p.name} — ${p.status || p.group}${p.note ? ` (${p.note})` : ""}`, url: p.url }),
    );
    return out;
  });
  const over = tls.some((t) => t.free < 0);
  const empty = !all.length;

  return (
    <main className="page-container">
      <PageHeading
        eyebrow="나만의 여행, 마지막 확인"
        title={empty ? "아직 담은 장소가 없어요." : "설렘을 담은 여행이 완성됐어요."}
        text="떠나기 전에 예약이 필요한 곳과 휴관일을 확인하고, 함께 갈 사람에게 공유해 보세요."
      />
      <div className="review-layout">
        <section className="review-card">
          <span className="hero-badge">
            <Check size={13} />
            여행 일정
          </span>
          <h2>{name}</h2>
          <p>
            {prefs.date ? days.map((_, i) => dayLabel(prefs, i)).join(" → ") : "날짜 미정"} · {companionLabels[prefs.companion]} ·{" "}
            {transportLabels[prefs.transport]}
            <br />
            {prefs.fields.join(" · ")}
          </p>
          <div className="review-stats">
            {[
              { label: "여행 장소", value: `${all.length}곳` },
              { label: "이동시간(추정)", value: durationLabel(sum("travel")) },
              { label: "활동시간", value: durationLabel(sum("activity")) },
              { label: "확인할 것", value: `${checks.length}건` },
            ].map((s) => (
              <div key={s.label}>
                <small>{s.label}</small>
                <strong>{s.value}</strong>
              </div>
            ))}
          </div>
          {tls.map((t, d) => (
            <div className="review-itinerary" key={d}>
              {days.length > 1 && (
                <h3 className="rv-day">
                  {d + 1}일차 · {dayLabel(prefs, d)}
                </h3>
              )}
              {t.rows.map((r, i) => (
                <div className="review-row" key={r.spot.id}>
                  <span>{i + 1}</span>
                  <strong>{r.spot.name}</strong>
                  <small>
                    {timeLabel(r.start)}–{timeLabel(r.end)}
                  </small>
                </div>
              ))}
              {!t.rows.length && <p className="text-sm text-muted-foreground">이날은 비어 있어요.</p>}
            </div>
          ))}
          <div className="warning-box">
            <h3>
              <Info size={15} />
              떠나기 전 확인해주세요 {checks.length > 0 && `(${checks.length})`}
            </h3>
            {checks.length ? (
              <ul className="rv-checks">
                {checks.map((c) => (
                  <li key={c.key}>
                    <label>
                      <input type="checkbox" /> <span>{c.text}</span>
                    </label>
                    {c.url && (
                      <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label="공식 안내 열기">
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p>예약이 필요하거나 휴관인 곳은 없어요. 그래도 방문 전 공식 안내를 한 번 확인해 주세요.</p>
            )}
            {over && <p className="text-destructive">마무리 시간을 넘는 날이 있어요. 장소를 줄이거나 다른 날로 옮겨 주세요.</p>}
          </div>
          <Link to="/planner" search={{ tab: "timeline" }} className="btn btn-outline">
            <ArrowLeft size={14} />
            일정 수정
          </Link>
        </section>
        <aside className="review-aside">
          <Bookmark size={25} className="text-primary mb-4" />
          <h3>이 여행을 저장하고 나눠요.</h3>
          <p>이 기기에 저장되고, 링크로 공유하면 받는 사람도 같은 일정을 열 수 있어요.</p>
          <label htmlFor="trip-name" className="field-label">
            여행 이름
          </label>
          <input id="trip-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <button
            className="btn btn-primary"
            disabled={!name.trim() || empty}
            onClick={() => {
              setSaved([
                ...saved,
                { id: crypto.randomUUID(), name: name.trim(), days: days.map((d) => [...d]), prefs: { ...prefs }, savedAt: new Date().toISOString() },
              ]);
              toast.success("일정을 저장했어요.");
              navigate({ to: "/saved" });
            }}
          >
            <Bookmark size={15} />
            일정 저장하기
          </button>
          <button className="btn btn-outline" disabled={empty} onClick={() => shareTrip(name, prefs, days)}>
            <Share2 size={15} />
            링크로 공유
          </button>
          <div className="rv-minor">
            <button
              className="btn btn-outline"
              disabled={empty}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(tripText(name, prefs, days));
                  toast.success("일정을 글로 복사했어요");
                } catch {
                  window.prompt("복사하세요", tripText(name, prefs, days));
                }
              }}
            >
              <Copy size={14} /> 글로 복사
            </button>
            <button className="btn btn-outline" disabled={empty} onClick={() => window.print()}>
              <Printer size={14} /> 인쇄
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
