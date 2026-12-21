import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Users,
  Heart,
  Telescope,
  UserRound,
  Car,
  TrainFront,
  Compass,
  Sparkles,
  CalendarDays,
  Footprints,
  Check,
  Croissant,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/trip/layout";
import { useTrip } from "@/components/trip/trip-context";
import {
  createSteps,
  dayLabel,
  durations,
  fieldOptions,
  getSpot,
  initialPreferences,
  pageHead,
  recommend,
  validateStep,
} from "@/lib/trip";

export const Route = createFileRoute("/create")({
  head: () =>
    pageHead("여행 일정 만들기", "세 번의 선택으로 휴관일을 피한 나만의 대전 과학 여행 일정을 받아보세요."),
  component: Create,
});

const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

function Create() {
  const { prefs, setPrefs, days, setDays, setActiveDay } = useTrip();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [more, setMore] = useState(false);
  const navigate = useNavigate();
  const update = <K extends keyof typeof initialPreferences>(key: K, value: (typeof initialPreferences)[K]) =>
    setPrefs({ ...prefs, [key]: value });
  const multi = (key: "fields" | "styles", value: string) =>
    update(key, prefs[key].includes(value) ? prefs[key].filter((v) => v !== value) : [...prefs[key], value]);
  const preview = useMemo(() => (prefs.date ? recommend(prefs) : []), [prefs]);
  const hadPlan = days.some((d) => d.length);

  const finish = () => {
    const before = days;
    setDays(preview);
    setActiveDay(0);
    navigate({ to: "/planner", search: { tab: "timeline" } });
    toast.success("휴관일을 피한 추천 일정을 만들었어요", {
      description: "순서를 바꾸거나 장소를 더하며 자유롭게 다듬어 보세요.",
      action: hadPlan ? { label: "이전 일정 복원", onClick: () => setDays(before) } : undefined,
    });
  };
  const next = () => {
    const message = validateStep(step, prefs);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    if (step === 2) finish();
    else setStep(step + 1);
  };

  return (
    <main className="page-container">
      <PageHeading
        eyebrow="세 번만 고르면 완성"
        title="어떤 과학 여행을 떠나볼까요?"
        text="날짜를 알려주시면 휴관일을 피해서, 동행과 관심사에 맞춰 일정을 바로 짜 드려요."
      />
      <div className="form-layout">
        <section className="form-card">
          <div className="stepper" aria-label="입력 진행 단계">
            {createSteps.map((s, i) => (
              <button
                key={s}
                className={step === i ? "current" : ""}
                aria-current={step === i ? "step" : undefined}
                onClick={() => i < step && setStep(i)}
                disabled={i > step}
              >
                <i>{i < step ? <Check size={12} /> : i + 1}</i>
                {s}
              </button>
            ))}
          </div>
          <h2>{["언제 떠나세요?", "누구와, 어떻게 이동하나요?", "무엇이 가장 궁금한가요?"][step]}</h2>
          <p>
            {
              [
                "날짜를 알면 휴관일을 피해서 일정을 짜 드려요.",
                "함께하는 사람과 이동수단에 맞춰 동선과 속도를 조절할게요.",
                "여러 개 골라도 좋아요. 모르겠다면 '아직 잘 모르겠음'을 눌러주세요.",
              ][step]
            }
          </p>
          <div className="form-fields">
            {step === 0 && (
              <>
                <div className="full-field">
                  <label htmlFor="trip-date" className="field-label">
                    여행 날짜 <span className="text-primary">*</span>
                  </label>
                  <input
                    id="trip-date"
                    type="date"
                    min={today()}
                    value={prefs.date}
                    onChange={(e) => update("date", e.target.value)}
                  />
                  {prefs.date && (
                    <small className="field-hint">
                      {Array.from({ length: durations.indexOf(prefs.duration as (typeof durations)[number]) + 1 }, (_, i) =>
                        dayLabel(prefs, i),
                      ).join(" → ")}
                    </small>
                  )}
                </div>
                <div className="full-field">
                  <span className="field-label">여행 기간</span>
                  <div className="choice-row">
                    {durations.map((v) => (
                      <button
                        key={v}
                        className={`choice ${prefs.duration === v ? "chosen" : ""}`}
                        aria-pressed={prefs.duration === v}
                        onClick={() => update("duration", v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="start-time" className="field-label">
                    하루 시작
                  </label>
                  <input id="start-time" type="time" step={900} value={prefs.start} onChange={(e) => update("start", e.target.value)} />
                </div>
                <div>
                  <label htmlFor="end-time" className="field-label">
                    하루 마무리
                  </label>
                  <input id="end-time" type="time" step={900} value={prefs.end} onChange={(e) => update("end", e.target.value)} />
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <div className="full-field">
                  <span className="field-label">동행</span>
                  <div className="choice-row">
                    {[
                      { id: "family", label: "아이와 함께하는 가족", icon: Users },
                      { id: "couple", label: "과학을 좋아하는 커플", icon: Heart },
                      { id: "group", label: "과학 매니아 그룹", icon: Telescope },
                      { id: "solo", label: "혼자 떠나는 여행", icon: UserRound },
                    ].map((o) => (
                      <button
                        key={o.id}
                        className={`choice choice-icon ${prefs.companion === o.id ? "chosen" : ""}`}
                        aria-pressed={prefs.companion === o.id}
                        onClick={() => update("companion", o.id)}
                      >
                        <o.icon size={24} />
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="full-field">
                  <span className="field-label">이동수단</span>
                  <div className="choice-row">
                    {[
                      { id: "car", label: "자차", icon: Car },
                      { id: "public_transport", label: "대중교통", icon: TrainFront },
                      { id: "either", label: "상관없음", icon: Compass },
                    ].map((o) => (
                      <button
                        key={o.id}
                        className={`choice choice-icon ${prefs.transport === o.id ? "chosen" : ""}`}
                        aria-pressed={prefs.transport === o.id}
                        onClick={() => update("transport", o.id)}
                      >
                        <o.icon size={22} />
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="full-field">
                  <button className="text-link" onClick={() => setMore(!more)} aria-expanded={more}>
                    {more ? "세부 조건 접기" : "세부 조건 (선택) — 인원·나이·걷기"}
                  </button>
                </div>
                {more && (
                  <>
                    <div>
                      <label htmlFor="people" className="field-label">
                        여행 인원
                      </label>
                      <input
                        id="people"
                        type="number"
                        min="1"
                        max="30"
                        value={prefs.people}
                        onChange={(e) => update("people", Math.max(1, Number(e.target.value)))}
                      />
                    </div>
                    {prefs.companion === "family" ? (
                      <div>
                        <label htmlFor="child-age" className="field-label">
                          아이 나이
                        </label>
                        <input
                          id="child-age"
                          type="number"
                          min="0"
                          max="18"
                          value={prefs.childAge}
                          onChange={(e) => update("childAge", e.target.value)}
                        />
                      </div>
                    ) : (
                      <div>
                        <span className="field-label">콘텐츠 난이도</span>
                        <div className="choice-row">
                          {["입문", "일반", "심화"].map((v) => (
                            <button
                              key={v}
                              onClick={() => update("difficulty", v)}
                              className={`choice ${prefs.difficulty === v ? "chosen" : ""}`}
                              aria-pressed={prefs.difficulty === v}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="full-field">
                      <span className="field-label">걷기는 어느 정도가 좋으세요?</span>
                      <div className="choice-row">
                        {["가볍게 걷기", "적당히 걷기", "많이 걸어도 좋아요"].map((v) => (
                          <button
                            key={v}
                            className={`choice ${prefs.walking === v ? "chosen" : ""}`}
                            aria-pressed={prefs.walking === v}
                            onClick={() => update("walking", v)}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
            {step === 2 && (
              <>
                <div className="full-field choice-row">
                  {fieldOptions.map((v) => (
                    <button
                      key={v}
                      className={`choice ${prefs.fields.includes(v) ? "chosen" : ""}`}
                      aria-pressed={prefs.fields.includes(v)}
                      onClick={() => multi("fields", v)}
                    >
                      {prefs.fields.includes(v) && "✓ "}
                      {v}
                    </button>
                  ))}
                </div>
                <div className="full-field">
                  <span className="field-label">여행 스타일 (선택)</span>
                  <div className="choice-row">
                    {["직접 체험하기", "깊이 있게 탐구하기", "아이 교육 중심", "휴식 중심"].map((v) => (
                      <button
                        key={v}
                        className={`choice ${prefs.styles.includes(v) ? "chosen" : ""}`}
                        aria-pressed={prefs.styles.includes(v)}
                        onClick={() => multi("styles", v)}
                      >
                        {prefs.styles.includes(v) && "✓ "}
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="full-field bread-toggle">
                  <input type="checkbox" checked={prefs.bread} onChange={(e) => update("bread", e.target.checked)} />
                  <Croissant size={18} />
                  <span>
                    <strong>성심당 빵지순례 포함</strong>
                    <small>점심 무렵 동선에서 가장 가까운 성심당 지점을 넣어 드려요.</small>
                  </span>
                </label>
              </>
            )}
          </div>
          {error && (
            <div className="error-text" role="alert">
              {error}
            </div>
          )}
          <div className="form-actions">
            <button
              className="btn btn-outline"
              onClick={() => {
                if (step === 0) navigate({ to: "/planner", search: { tab: "spots" } });
                else setStep(step - 1);
                setError("");
              }}
            >
              <ArrowLeft size={15} />
              {step === 0 ? "직접 고를게요" : "이전"}
            </button>
            <span className="text-xs text-muted-foreground">{step + 1} / 3</span>
            <button className="btn btn-primary" onClick={next}>
              {step === 2 ? "추천 일정 받기" : "다음"}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
        <aside className="form-aside">
          <Sparkles size={28} className="text-primary" />
          <h3>
            당신의 호기심이
            <br />
            여행의 시작이에요.
          </h3>
          {preview.length && preview.some((d) => d.length) ? (
            <div className="aside-preview" aria-live="polite">
              <strong>지금 조건이라면 이런 일정이 나와요</strong>
              {preview.map((d, i) => (
                <div key={i}>
                  <small>
                    {i + 1}일차 {dayLabel(prefs, i)}
                  </small>
                  <ol>
                    {d.map((id) => (
                      <li key={id}>
                        <MapPin size={12} /> {getSpot(id)?.name}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          ) : (
            <p>날짜를 고르면 여기서 추천 일정을 미리 보여드려요.</p>
          )}
          <div className="aside-facts">
            <span>
              <CalendarDays size={15} /> 휴관일은 자동으로 피해요
            </span>
            <span>
              <Users size={15} /> 동행에 맞춘 장소와 개수
            </span>
            <span>
              <Footprints size={15} /> 실제 거리로 계산한 이동시간
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}
