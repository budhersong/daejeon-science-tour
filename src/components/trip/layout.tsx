import { Link, useRouterState } from "@tanstack/react-router";
import { Atom, ArrowUpRight, Bookmark, Home, Map, Plus, Compass } from "lucide-react";
import { useTrip } from "./trip-context";
import { dataAsOf } from "@/lib/trip";
export function Header() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { days, saved } = useTrip();
  const planned = days.flat().length;
  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="대전과한여행 홈">
          <span className="brand-icon">
            <Atom size={27} />
          </span>
          <span>
            대전<span className="brand-accent">과한</span>여행
            <small>SCIENCE, MEETS YOUR JOURNEY</small>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="주 메뉴">
          <Link to="/" className={path === "/" ? "active" : ""}>
            홈
          </Link>
          <Link to="/create" className={path === "/create" ? "active" : ""}>
            여행 일정 만들기
          </Link>
          <Link to="/planner" className={path === "/planner" ? "active" : ""}>
            나의 여행 지도{planned > 0 && ` (${planned})`}
          </Link>
        </nav>
        <Link to="/saved" className="header-saved">
          <Bookmark size={17} /> 저장한 일정{saved.length > 0 && ` ${saved.length}`} <ArrowUpRight size={15} />
        </Link>
      </header>
      <nav className="mobile-nav" aria-label="모바일 메뉴">
        {[
          { to: "/" as const, text: "홈", icon: Home },
          { to: "/create" as const, text: "일정 만들기", icon: Plus },
          { to: "/planner" as const, text: "지도", icon: Map },
          { to: "/saved" as const, text: "저장한 일정", icon: Bookmark },
        ].map((item) => (
          <Link key={item.to} to={item.to} className={path === item.to ? "active" : ""}>
            <item.icon size={20} />
            <span>{item.text}</span>
            {item.to === "/planner" && planned > 0 && <span className="nav-badge">{planned}</span>}
          </Link>
        ))}
      </nav>
    </>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <Atom size={22} /> 대전과한여행 <span>과학이 여행이 되는 순간.</span>
      </div>
      <span>장소 정보 기준일 {dataAsOf} · 방문 전 공식 안내를 확인해 주세요</span>
      <span>© 2026 대전과한여행</span>
    </footer>
  );
}
export function PageHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <div className="page-heading">
      <span className="eyebrow">
        <Compass size={14} />
        {eyebrow}
      </span>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
