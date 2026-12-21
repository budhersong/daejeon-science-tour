import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Sparkles,
  Users,
  Heart,
  Telescope,
  Route as RouteIcon,
  SlidersHorizontal,
  MapPin,
  Check,
  Atom,
  Footprints,
  Compass,
} from "lucide-react";
import { ScienceMap } from "@/components/trip/science-map";
import { useTrip } from "@/components/trip/trip-context";
import { dataAsOf, pageHead, spots } from "@/lib/trip";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead("나만의 과학 여행", "동행자와 관심 분야에 맞춰 설계하는 대전의 새로운 과학 여행."),
  component: Home,
});
function Home() {
  const { prefs, setPrefs, days } = useTrip();
  const planned = days.flat().length;
  const scienceCount = spots.filter((s) => !s.anchor && s.verified).length;
  const liveCount = spots.reduce((a, s) => a + s.programs.filter((p) => !p.past).length, 0);
  const types = [
    {
      id: "family",
      icon: Users,
      title: "함께 발견하는 가족 여행",
      text: "아이의 호기심을 따라, 무리 없는 동선과\n즐거운 과학 체험을 담아요.",
      tags: ["어린이 눈높이", "체험과 휴식"],
      tone: "family",
    },
    {
      id: "couple",
      icon: Heart,
      title: "취향을 나누는 커플 여행",
      text: "함께 경험하고, 대화하고, 기록하는\n우리만의 조금 특별한 하루.",
      tags: ["여유로운 동선", "사진과 기록"],
      tone: "couple",
    },
    {
      id: "group",
      icon: Telescope,
      title: "깊이 탐구하는 과학 여행",
      text: "좋아하는 과학에 조금 더 가까이.\n관심 분야를 따라 깊게 탐험해요.",
      tags: ["심화 탐구", "혼자 또는 함께"],
      tone: "enthusiast",
    },
  ];
  return (
    <main className="home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="hero-badge">
            <Sparkles size={14} /> 호기심이 이끄는 새로운 여행
          </span>
          <h1>
            대전에서 만나는
            <br />
            <span>나만의 과학 여행</span>
            <span className="heading-star">✳</span>
          </h1>
          <p>
            누구와 가는지, 무엇이 궁금한지.
            <br />
            당신의 취향과 속도에 맞는 과학 여행을 함께 설계해요.
          </p>
          <div className="hero-actions">
            {planned > 0 ? (
              <>
                <Link to="/planner" search={{ tab: "timeline" }} className="btn btn-primary">
                  만들던 일정 이어서 보기 ({planned}곳) <ArrowRight size={18} />
                </Link>
                <Link to="/create" className="btn btn-outline">
                  새 일정 만들기
                </Link>
              </>
            ) : (
              <>
                <Link to="/create" className="btn btn-primary">
                  3단계로 일정 만들기 <ArrowRight size={18} />
                </Link>
                <Link to="/saved" className="btn btn-outline">
                  <Bookmark size={17} />
                  저장한 일정 불러오기
                </Link>
              </>
            )}
          </div>
          <div className="hero-benefits">
            <span>
              <Check size={14} /> 휴관일 자동 회피
            </span>
            <span>
              <Check size={14} /> 실제 지도·길찾기
            </span>
            <span>
              <Check size={14} /> 성심당 빵지순례
            </span>
          </div>
          <div className="hero-footnote">
            <span className="little-orbit">
              <Atom size={19} />
            </span>
            <span>정답이 없는 여행, 발견이 있는 하루.</span>
          </div>
        </div>
        <div className="hero-map-wrap">
          <span className="map-caption">
            YOUR LITTLE SCIENCE ADVENTURE <Sparkles size={13} />
          </span>
          <ScienceMap preview days={planned ? days : [["F12", "F01", "SSD-DCC", "F13", "F02"]]} />
          <div className="map-outside-stamp">
            <Compass size={23} />
            <span>
              호기심을 따라
              <br />
              <strong>어디든, 새롭게</strong>
            </span>
          </div>
        </div>
      </section>
      <section className="value-strip">
        <div>
          <span className="value-icon">
            <SlidersHorizontal size={23} />
          </span>
          <div>
            <strong>당신을 위한 여행 설계</strong>
            <p>동행자, 관심 분야, 여행 스타일을 반영해요.</p>
          </div>
        </div>
        <div>
          <span className="value-icon">
            <RouteIcon size={23} />
          </span>
          <div>
            <strong>지도와 일정을 한눈에</strong>
            <p>장소와 동선을 연결해 쉽게 계획해요.</p>
          </div>
        </div>
        <div>
          <span className="value-icon">
            <Footprints size={23} />
          </span>
          <div>
            <strong>무리 없이, 더 즐겁게</strong>
            <p>이동과 휴식까지 생각한 나만의 속도.</p>
          </div>
        </div>
      </section>
      <section className="audience-section">
        <div className="section-title">
          <div>
            <span className="section-kicker">함께라서, 나다워서</span>
            <h2>어떤 여행을 꿈꾸고 있나요?</h2>
            <p>같은 과학도 누구와 만나느냐에 따라 다른 여행이 되니까요.</p>
          </div>
          <span className="section-side">
            여행의 시작은 당신의 취향에서 <ArrowUpRight size={16} />
          </span>
        </div>
        <div className="audience-grid">
          {types.map((type) => (
            <Link
              to="/create"
              key={type.id}
              className={`audience-card ${type.tone}`}
              onClick={() => setPrefs({ ...prefs, companion: type.id })}
            >
              <div className="audience-card-top">
                <span className="audience-icon">
                  <type.icon size={30} strokeWidth={1.5} />
                </span>
                <span className="card-arrow">
                  <ArrowUpRight size={20} />
                </span>
              </div>
              <h3>{type.title}</h3>
              <p>{type.text}</p>
              <div className="tag-row">
                {type.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <div className="audience-decoration">
                <type.icon size={92} strokeWidth={0.6} />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="how-section">
        <div className="how-intro">
          <span className="section-kicker">복잡한 계획은 가볍게</span>
          <h2>
            세 번의 설렘,
            <br />
            하나의 나만의 여행.
          </h2>
          <p>
            처음부터 완벽할 필요 없어요.
            <br />
            당신의 여행은 언제든 바꿀 수 있으니까.
          </p>
          <Link to="/create" className="text-link">
            지금 여행 설계하기 <ArrowRight size={17} />
          </Link>
        </div>
        <div className="how-steps">
          {[
            {
              icon: SlidersHorizontal,
              title: "당신의 여행을 알려주세요",
              text: "동행자, 이동수단, 관심 있는 과학 분야를 선택해요.",
            },
            {
              icon: MapPin,
              title: "지도 위에서 일정을 다듬어요",
              text: "마음에 드는 스팟을 담고, 여행의 흐름을 살펴봐요.",
            },
            {
              icon: Bookmark,
              title: "나만의 여행을 완성해요",
              text: "일정을 검토하고, 새로운 발견을 만나러 떠나요.",
            },
          ].map((step, i) => (
            <div className="how-step" key={step.title}>
              <span className="step-number">0{i + 1}</span>
              <span className="step-icon">
                <step.icon size={23} />
              </span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <div className="prototype-note">
        <span className="prototype-label">장소 정보</span>
        <p>
          대전 과학 장소 {scienceCount}곳과 성심당 4개 지점, 진행 중인 프로그램 {liveCount}개를 담았어요
          (기준일 {dataAsOf}). 운영시간·예약 조건은 방문 전 공식 안내에서 꼭 확인해 주세요.
        </p>
        <Atom size={19} />
      </div>
    </main>
  );
}
