import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Bookmark, Plus, Copy, Trash2, Pencil, ArrowRight, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageHeading } from "@/components/trip/layout";
import { useTrip } from "@/components/trip/trip-context";
import { companionLabels, dayLabel, getSpot, pageHead, transportLabels } from "@/lib/trip";
import { shareTrip } from "@/lib/share";

export const Route = createFileRoute("/saved")({
  head: () => pageHead("저장한 일정", "저장한 과학 여행 일정을 다시 열고, 나누고, 다듬어 보세요."),
  component: Saved,
});

function Saved() {
  const { saved, setSaved, setDays, setPrefs, setActiveDay, ready } = useTrip();
  const navigate = useNavigate();
  const [editing, setEditing] = useState("");
  const [name, setName] = useState("");
  const remove = (id: string) => {
    const before = saved;
    const t = saved.find((s) => s.id === id);
    setSaved(saved.filter((s) => s.id !== id));
    toast(`'${t?.name}'을(를) 삭제했어요`, { action: { label: "되돌리기", onClick: () => setSaved(before) } });
  };
  return (
    <main className="page-container">
      <div className="flex items-start justify-between gap-4">
        <PageHeading eyebrow="다시 꺼내 보는 설렘" title="저장한 여행 일정" text="이 기기에 저장된 일정이에요. 열어서 다듬거나 링크로 나눌 수 있어요." />
        <Link to="/create" className="btn btn-outline">
          <Plus size={15} />새 여행
        </Link>
      </div>
      {!ready ? null : !saved.length ? (
        <section className="empty-state">
          <Bookmark size={42} strokeWidth={1.3} />
          <h2>첫 번째 여행을 기다리고 있어요.</h2>
          <p>
            일정을 만든 뒤 ‘검토·저장·공유’에서 저장하면
            <br />
            이곳에서 다시 만날 수 있어요.
          </p>
          <Link to="/create" className="btn btn-primary">
            여행 일정 만들기
            <ArrowRight size={16} />
          </Link>
        </section>
      ) : (
        <div className="saved-grid">
          {[...saved].reverse().map((trip) => {
            const count = trip.days.flat().length;
            const first = trip.days.flat().slice(0, 3).map((id) => getSpot(id)?.name).filter(Boolean);
            return (
              <article className="saved-card" key={trip.id}>
                <span className="hero-badge">
                  <Bookmark size={13} />
                  {trip.prefs.date ? trip.days.map((_, i) => dayLabel(trip.prefs, i)).join(" → ") : "날짜 미정"}
                </span>
                <h2>{trip.name}</h2>
                <p>
                  {companionLabels[trip.prefs.companion]} · {transportLabels[trip.prefs.transport]} · 장소 {count}곳
                  <br />
                  <small>{first.join(" → ")}{count > 3 ? " …" : ""}</small>
                </p>
                <div className="saved-card-actions">
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setPrefs(trip.prefs);
                      setDays(trip.days);
                      setActiveDay(0);
                      navigate({ to: "/planner", search: { tab: "timeline" } });
                    }}
                  >
                    일정 열기
                    <ArrowRight size={13} />
                  </button>
                  <button className="icon-btn" aria-label={`${trip.name} 공유`} onClick={() => shareTrip(trip.name, trip.prefs, trip.days)}>
                    <Share2 size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`${trip.name} 이름 변경`}
                    onClick={() => {
                      setEditing(trip.id);
                      setName(trip.name);
                    }}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`${trip.name} 복제`}
                    onClick={() => setSaved([...saved, { ...trip, id: crypto.randomUUID(), name: `${trip.name} (복사)` }])}
                  >
                    <Copy size={15} />
                  </button>
                  <button className="icon-btn" aria-label={`${trip.name} 삭제`} onClick={() => remove(trip.id)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Dialog
        open={!!editing}
        onOpenChange={(v) => {
          if (!v) setEditing("");
        }}
      >
        <DialogContent className="detail-dialog">
          <DialogTitle>여행에 새 이름을 붙여주세요</DialogTitle>
          <DialogDescription>나만의 발견을 기억할 이름이면 좋아요.</DialogDescription>
          <label htmlFor="rename" className="field-label">
            여행 이름
          </label>
          <input id="rename" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <button
            className="btn btn-primary"
            disabled={!name.trim()}
            onClick={() => {
              setSaved(saved.map((s) => (s.id === editing ? { ...s, name: name.trim() } : s)));
              setEditing("");
            }}
          >
            이름 변경
          </button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
