import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Check, Sparkles, Navigation, ExternalLink, AlertTriangle, Croissant } from "lucide-react";
import {
  categories,
  dataNotice,
  dayCount,
  dayLabel,
  durationLabel,
  getSpot,
  isClosedOn,
  navUrl,
  weekdayName,
} from "@/lib/trip";
import { useTrip } from "./trip-context";

export function SpotDetail({ id, onDone }: { id: string; onDone?: () => void }) {
  const { prefs, dayOf, addSpot, removeSpot, activeDay } = useTrip();
  const spot = getSpot(id);
  const [pick, setPick] = useState(activeDay);
  const [showPast, setShowPast] = useState(false);
  if (!spot)
    return (
      <div className="detail-body">
        <h2>장소를 찾을 수 없어요</h2>
        <Link to="/planner" className="btn btn-primary">
          여행 지도로 돌아가기
        </Link>
      </div>
    );
  const cat = categories[spot.cat];
  const inDay = dayOf(id);
  const n = dayCount(prefs);
  const live = spot.programs.filter((p) => !p.past);
  const past = spot.programs.filter((p) => p.past);
  const anchor = spot.nearestAnchor ? getSpot(spot.nearestAnchor.id) : null;
  const hours = spot.alwaysOpen ? "상시 개방" : spot.hoursText || "확인 필요";
  const closed = spot.closed.length
    ? `${spot.closed.map(weekdayName).join("·")}요일 휴관`
    : spot.verified && spot.open
      ? "정기 휴관 정보 없음"
      : "확인 필요";
  return (
    <div className="detail-body">
      <div className="detail-art" aria-hidden="true">
        <span style={{ fontSize: 56 }}>{cat.icon}</span>
      </div>
      <h2>{spot.name}</h2>
      <p>{spot.desc}</p>
      <div className="tag-row mt-3">
        <span>{cat.label}</span>
        <span>{spot.indoor ? "실내" : "야외"}</span>
        {spot.kids && <span>아이 추천</span>}
        <span>{durationLabel(spot.stay)}</span>
        {!spot.verified && <span>기본 추천 장소</span>}
      </div>
      <div className="detail-grid">
        <div>
          <small>운영시간</small>
          <strong>{hours}</strong>
        </div>
        <div>
          <small>휴관</small>
          <strong>{closed}</strong>
        </div>
        <div>
          <small>요금 · 이용</small>
          <strong>{[spot.fee, spot.access].filter(Boolean).join(" · ") || "확인 필요"}</strong>
        </div>
        <div>
          <small>주소</small>
          <strong>{spot.address || spot.district}</strong>
        </div>
      </div>

      {live.length > 0 && (
        <section className="sd-programs">
          <h3>지금 확인할 수 있는 프로그램 {live.length}</h3>
          <ul>
            {live.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.name}</strong>
                  <span className={`sd-status ${/예약|접수|신청|모집|회차/.test(p.status + p.group) ? "need" : ""}`}>
                    {p.status || p.group}
                  </span>
                </div>
                <small>
                  {[p.eligibility, p.price, p.schedule, p.start && `${p.start}${p.end ? `~${p.end}` : ""}`]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                {p.note && <small className="sd-note">{p.note}</small>}
                {p.url && (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-link">
                    공식 안내 <ExternalLink size={12} />
                  </a>
                )}
              </li>
            ))}
          </ul>
          {past.length > 0 && (
            <button className="sd-past-toggle" onClick={() => setShowPast(!showPast)}>
              {showPast ? "지난·마감 프로그램 접기" : `지난·마감 프로그램 ${past.length}개 보기`}
            </button>
          )}
          {showPast && (
            <ul className="sd-past">
              {past.map((p) => (
                <li key={p.id}>
                  <strong>{p.name}</strong> <small>{p.group}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="mission-box">
        <h3 className="flex items-center gap-2">
          <Sparkles size={14} />
          현장 미션
        </h3>
        <p>{spot.question || "관찰한 현상을 한 문장으로 기록하고, 왜 그런지 함께 이야기해보세요."}</p>
      </div>

      {anchor && spot.nearestAnchor && (
        <p className="sd-anchor">
          <Croissant size={14} /> 가까운 성심당: <strong>{anchor.name}</strong> (직선 {(spot.nearestAnchor.m / 1000).toFixed(1)}km)
        </p>
      )}

      {inDay < 0 && n > 1 && (
        <div className="sd-daypick" role="group" aria-label="담을 날짜">
          {Array.from({ length: n }, (_, i) => (
            <button
              key={i}
              className={`choice ${pick === i ? "chosen" : ""}`}
              aria-pressed={pick === i}
              onClick={() => setPick(i)}
            >
              {i + 1}일차 {dayLabel(prefs, i)}
              {isClosedOn(spot, prefs, i) && " · 휴관"}
            </button>
          ))}
        </div>
      )}
      {inDay < 0 && isClosedOn(spot, prefs, n > 1 ? pick : activeDay) && (
        <p className="sd-warn">
          <AlertTriangle size={14} /> 선택한 날은 휴관일이에요. 다른 날에 담는 걸 추천해요.
        </p>
      )}

      <div className="sd-actions">
        <a href={navUrl(spot)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
          <Navigation size={15} /> 길찾기
        </a>
        {inDay >= 0 ? (
          <button
            className="btn btn-outline"
            onClick={() => {
              removeSpot(id);
              onDone?.();
            }}
          >
            <Check size={16} />
            {inDay + 1}일차에 담김 · 빼기
          </button>
        ) : (
          <button
            className="btn btn-primary"
            onClick={() => {
              addSpot(id, n > 1 ? pick : activeDay);
              onDone?.();
            }}
          >
            <Plus size={16} />
            일정에 추가
          </button>
        )}
      </div>
      {spot.url && (
        <a href={spot.url} target="_blank" rel="noopener noreferrer" className="text-link mt-3">
          공식 안내 페이지 <ExternalLink size={12} />
        </a>
      )}
      <p className="mt-4 text-center sd-fine">
        {dataNotice}
        {!spot.lat && " 이 장소는 위치 좌표가 없어 지도와 이동시간 계산에서 빠져요."}
      </p>
    </div>
  );
}
