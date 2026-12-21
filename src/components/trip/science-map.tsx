import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { Atom, Leaf, Rocket, Trees, Plus, Minus, Maximize, LocateFixed } from "lucide-react";
import { categories, getSpot, hasCoords, spots, type Spot } from "@/lib/trip";
import "leaflet/dist/leaflet.css";

/** 초안 호환용 아이콘 세트 */
export const scienceIcons = { atom: Atom, leaf: Leaf, rocket: Rocket, tree: Trees };
export const DAY_COLORS = ["#2f6f68", "#d9822b", "#7a5cc2"];
const CENTER: [number, number] = [36.365, 127.385];

function pin(s: Spot, label: string, color: string, opts: { selected?: boolean; dim?: boolean; done?: boolean }) {
  const cls = ["sm-pin", opts.selected ? "is-selected" : "", opts.dim ? "is-dim" : ""].join(" ");
  return `<div class="${cls}" style="--pin:${color}"><span class="sm-pin-art">${categories[s.cat].icon}</span><span class="sm-pin-num">${opts.done ? "✓" : label}</span></div>`;
}

/**
 * 실제 지도(OpenStreetMap) 위에 장소와 일정 동선을 보여줘요.
 * - 일정에 담긴 장소: 날짜 색 + 순서 번호
 * - 담지 않은 장소: 회색 점 (눌러서 상세 보기)
 */
export function ScienceMap({
  preview = false,
  selected = "",
  ids = [],
  days,
  activeDay = 0,
  completed = [],
  onSelect = () => {},
  showAll = true,
}: {
  preview?: boolean;
  selected?: string;
  ids?: string[];
  days?: string[][];
  activeDay?: number;
  completed?: string[];
  onSelect?: (id: string) => void;
  transport?: string;
  showAll?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const LRef = useRef<typeof Leaflet | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const allDays = days ?? [ids];
  const route = (allDays[activeDay] ?? []).map(getSpot).filter((s): s is Spot => !!s && hasCoords(s));

  // 지도는 브라우저에서만 불러와요 (서버 렌더 시 window 없음)
  useEffect(() => {
    let cancelled = false;
    import("leaflet")
      .then((mod) => {
        if (cancelled || !box.current || mapRef.current) return;
        const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as typeof Leaflet);
        LRef.current = L;
        const map = L.map(box.current, {
          zoomControl: false,
          attributionControl: true,
          scrollWheelZoom: !preview,
          dragging: !preview,
          doubleClickZoom: !preview,
          touchZoom: !preview,
          keyboard: !preview,
        }).setView(CENTER, preview ? 11 : 12);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap",
        }).addTo(map);
        layerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [preview]);

  const key = JSON.stringify([allDays, activeDay, selected, completed, showAll]);
  useEffect(() => {
    const L = LRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!ready || !L || !map || !layer) return;
    layer.clearLayers();
    const inPlan = new Map<string, { day: number; n: number }>();
    allDays.forEach((d, di) => d.forEach((id, k) => inPlan.set(id, { day: di, n: k + 1 })));
    spots.filter(hasCoords).forEach((s) => {
      const p = inPlan.get(s.id);
      if (!p && (!showAll || preview)) return;
      const html = p
        ? pin(s, String(p.n), DAY_COLORS[p.day % 3]!, {
            selected: s.id === selected,
            dim: p.day !== activeDay,
            done: completed.includes(s.id),
          })
        : `<div class="sm-dot ${s.id === selected ? "is-selected" : ""}" title="${s.name}"></div>`;
      const size: [number, number] = p ? [34, 42] : [16, 16];
      const m = L.marker([s.lat as number, s.lng as number], {
        icon: L.divIcon({ className: "sm-icon", html, iconSize: size, iconAnchor: p ? [17, 42] : [8, 8] }),
        title: s.name,
        alt: `${s.name} 지도 마커`,
        keyboard: !preview,
        zIndexOffset: p ? (p.day === activeDay ? 1000 : 500) : 0,
      }).addTo(layer);
      if (!preview) {
        m.bindTooltip(s.name, { direction: "top", offset: [0, p ? -40 : -8] });
        m.on("click", () => onSelectRef.current(s.id));
      }
    });
    if (route.length > 1)
      L.polyline(
        route.map((s) => [s.lat as number, s.lng as number] as [number, number]),
        { color: DAY_COLORS[activeDay % 3], weight: 4, opacity: 0.85, dashArray: "8 7" },
      ).addTo(layer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  const fit = () => {
    const L = LRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    if (route.length) map.fitBounds(L.latLngBounds(route.map((s) => [s.lat as number, s.lng as number])).pad(0.3), { maxZoom: 14 });
    else map.setView(CENTER, 12);
  };
  // 날짜를 바꾸거나 처음 열면 동선이 다 보이게
  const routeKey = route.map((s) => s.id).join();
  useEffect(() => {
    if (ready) fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, activeDay, routeKey]);
  useEffect(() => {
    const s = selected ? getSpot(selected) : null;
    if (ready && s && hasCoords(s) && !preview) mapRef.current?.panTo([s.lat, s.lng]);
  }, [ready, selected, preview]);

  return (
    <div className={`science-map ${preview ? "map-preview" : ""}`}>
      <div ref={box} className="sm-canvas" aria-label="대전 과학 여행 지도" role="region" />
      {failed && (
        <div className="sm-failed">지도를 불러오지 못했어요. 일정 기능은 그대로 쓸 수 있어요.</div>
      )}
      {!preview && (
        <div className="map-controls">
          <button aria-label="지도 확대" onClick={() => mapRef.current?.zoomIn()}>
            <Plus size={19} />
          </button>
          <button aria-label="지도 축소" onClick={() => mapRef.current?.zoomOut()}>
            <Minus size={19} />
          </button>
          <button aria-label="일정 동선 전체 보기" onClick={fit}>
            <Maximize size={17} />
          </button>
          <button
            aria-label="내 위치로 이동"
            onClick={() =>
              navigator.geolocation?.getCurrentPosition((p) =>
                mapRef.current?.setView([p.coords.latitude, p.coords.longitude], 14),
              )
            }
          >
            <LocateFixed size={17} />
          </button>
        </div>
      )}
      <div className="map-top-label">
        <span className="live-dot" />
        {preview ? "대전 과학 여행 지도" : "나만의 과학 탐험 지도"}
        {!preview && allDays.length > 1 && (
          <span className="sm-legend">
            {allDays.map((_, i) => (
              <span key={i}>
                <i style={{ background: DAY_COLORS[i % 3] }} />
                {i + 1}일차
              </span>
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
