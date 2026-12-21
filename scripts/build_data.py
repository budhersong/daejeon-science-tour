"""빵지순례 사이언스 통합 데이터(CSV) → 앱용 src/data/places.json 변환.

사용: python scripts/build_data.py data/bread_science src/data/places.json
원본 CSV를 고친 뒤 다시 실행하면 앱 데이터가 갱신됩니다.
"""
import csv
import json
import pathlib
import re
import sys

SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "data/bread_science")
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "src/data/places.json")

# 장소 → 앱 분류
CAT = {
    "F01": "science", "F03": "science", "F04": "science", "F12": "science", "F13": "science",
    "F02": "space",
    "F05": "nature", "F06": "nature", "F07": "nature", "F09": "nature", "F10": "nature",
    "N05": "nature", "N15": "nature", "N21": "nature",
    "N11": "lab", "N12": "lab", "N13": "lab",
    "N03": "edu", "N04": "edu", "N08": "edu", "N18": "edu", "N19": "edu", "N23": "edu",
    "N22": "edu", "N10": "edu", "F11": "edu",
}  # 나머지는 exp(체험·실험)
OUTDOOR = {"F06", "F07", "F10", "F12", "N05", "N15", "N17"}
STAY = {"science": 60, "space": 75, "nature": 45, "lab": 90, "edu": 60, "exp": 60}
PAST = {"지난 행사", "마감", "휴관"}

# 조사 항목 주제 → 앱 관심 분야 (여행 만들기 3단계의 선택지와 같은 이름)
FIELD_WORDS = [
    ("우주", ("천문", "우주", "항공")),
    ("AI·로봇", ("AI", "로봇", "코딩", "디지털", "전자")),
    ("생명과학", ("곤충", "생물", "조류", "수생", "식물", "농업", "생태")),
    ("물리·에너지", ("실험", "공학", "수학", "안전", "기계", "장비", "시연", "제작")),
    ("자연·환경", ("환경", "기후", "수자원", "호수", "생태", "목공")),
    ("지질·화석", ("지질", "자연유산", "화석")),
    ("과학기술의 역사", ("과학사", "화폐", "엑스포", "과학기술")),
]
FIELD_BASE = {"F01": ["우주", "생명과학", "지질·화석", "과학기술의 역사"], "F13": ["지질·화석"],
              "F04": ["지질·화석", "생명과학"], "F12": ["과학기술의 역사"], "N11": ["우주"],
              "N12": ["AI·로봇"], "N13": ["물리·에너지"]}

# 조사 자료에 없는 기본 추천 장소 (운영 정보는 공식 안내로 재확인 필요)
EXTRA = [
    dict(id="X-KAIST", name="KAIST 캠퍼스", cat="exp", district="유성구", address="대전광역시 유성구 대학로 291",
         lat=36.3721, lng=127.3604, stay=60, alwaysOpen=True, indoor=False, kids=True, fields=["AI·로봇", "물리·에너지"],
         desc="오리연못과 넓은 캠퍼스를 산책하며 과학 인재들의 공간을 느껴 보세요.", url="https://www.kaist.ac.kr"),
    dict(id="X-BRIDGE", name="엑스포다리 야경", cat="night", district="유성구", address="대전광역시 유성구 도룡동",
         lat=36.3735, lng=127.3860, stay=30, alwaysOpen=True, indoor=False, kids=True, fields=["과학기술의 역사"],
         desc="갑천을 가로지르는 조명 다리. 한빛탑과 함께 대전 대표 야경 포인트예요.", url=""),
    dict(id="X-LEE", name="이응노미술관", cat="art", district="서구", address="대전광역시 서구 둔산대로 157",
         lat=36.3667, lng=127.3863, stay=60, open="10:00", close="19:00", closed=[1], indoor=True, kids=False, fields=[],
         desc="고암 이응노의 작품을 소장한 미술관. 한밭수목원과 도보권이에요.", url="https://www.leeungnomuseum.or.kr"),
    dict(id="X-DMMA", name="대전시립미술관", cat="art", district="서구", address="대전광역시 서구 둔산대로 155",
         lat=36.3669, lng=127.3851, stay=60, open="10:00", close="19:00", closed=[1], indoor=True, kids=False, fields=["AI·로봇"],
         desc="예술과 과학기술을 접목한 전시가 자주 열리는 시립미술관.", url="https://www.daejeon.go.kr/dma"),
    dict(id="X-FOOT", name="유성온천 족욕체험장", cat="nature", district="유성구", address="대전광역시 유성구 봉명동",
         lat=36.3553, lng=127.3428, stay=30, alwaysOpen=True, indoor=False, kids=True, fields=["지질·화석"],
         desc="유성온천 공원의 무료 족욕장. 일정을 마무리하며 쉬어가기 좋아요(청소 시간엔 이용 불가).", url=""),
    dict(id="X-JANGTAE", name="장태산자연휴양림", cat="nature", district="서구", address="대전광역시 서구 장안로 461",
         lat=36.2189, lng=127.3384, stay=120, open="09:00", close="18:00", indoor=False, kids=True, fields=["자연·환경", "생명과학"],
         desc="메타세쿼이아 숲과 스카이웨이·출렁다리가 유명한 휴양림.", url=""),
]
KIDS_WORDS = ("유아", "어린이", "초등", "가족", "누구나", "아동")


def read(name):
    with open(SRC / name, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def parse_hours(text):
    """'09:30~17:30', '평일 10~18시', '3~10월 …, 11~2월 10:00~17:00' 같은 문구에서 개장·마감 추출."""
    if not text:
        return None, None
    t = text
    if "11~2월" in t:  # 계절 운영: 여행 시기(겨울) 기준
        t = t[t.index("11~2월"):]
    m = re.search(r"(\d{1,2}):(\d{2})\s*~\s*(\d{1,2}):(\d{2})", t)
    if m:
        return f"{int(m[1]):02d}:{m[2]}", f"{int(m[3]):02d}:{m[4]}"
    m = re.search(r"(\d{1,2})\s*~\s*(\d{1,2})\s*시", t)
    if m:
        return f"{int(m[1]):02d}:00", f"{int(m[2]):02d}:00"
    return None, None


anchors = read("anchors.csv")
venues = read("venues.csv")
items = {i["item_id"]: i for i in read("items.csv")}
links = read("item_venues.csv")

progs_by_venue = {}
for l in links:
    if l["venue_id"] and l["item_id"] in items:
        progs_by_venue.setdefault(l["venue_id"], []).append(items[l["item_id"]])

ANCHOR_NAME = {a["id"]: a["name"] for a in anchors}
places = []

for v in venues:
    vid = v["venue_id"]
    cat = CAT.get(vid, "exp")
    progs = progs_by_venue.get(vid, [])
    notes = " ".join(p["note"] + " " + p["schedule"] for p in progs)
    open_, close = parse_hours(v["hours"])
    closed = []
    if "화~일" in v["hours"] or re.search(r"월요일[^.]*휴관", notes):
        closed = [1]
    lat, lng = num(v["lat"]), num(v["lon"])
    active = [p for p in progs if p["group"] not in PAST]
    visitable = (v["access"] == "일반") or any(p["group"] == "방문 후보" for p in progs)
    who = " ".join(p["eligibility"] + " " + p["audience"] for p in active)
    dists = {k: num(v.get(f"{k}_m")) for k in ANCHOR_NAME}
    dists = {k: d for k, d in dists.items() if d is not None}
    near = min(dists, key=dists.get) if dists else None
    desc = v["description"] or next((p["description"] for p in active if p["description"]), "")
    if not desc and active:
        desc = f"{active[0]['name']} 등 {active[0]['topic']} 프로그램을 운영해요."
    words = " ".join(p["topic"] + " " + p["name"] for p in progs) + " " + v["name"]
    fields = list(dict.fromkeys(FIELD_BASE.get(vid, []) + [f for f, ws in FIELD_WORDS if any(w in words for w in ws)]))
    places.append({
        "id": vid,
        "fields": fields,
        "alwaysOpen": False,
        "verified": True,
        "name": v["name"],
        "cat": cat,
        "district": v["district"],
        "address": v["address"],
        "lat": lat, "lng": lng,
        "stay": int(v["visit_min_est"]) if v["visit_min_est"].isdigit() else STAY[cat],
        "hoursText": v["hours"] or "",
        "open": open_, "close": close,
        "closed": closed,
        "indoor": vid not in OUTDOOR,
        "kids": any(w in who for w in KIDS_WORDS),
        "fee": v["fee_type"] or "",
        "access": v["access"] or ("신청·예약형" if progs else ""),
        "visitable": bool(visitable and lat is not None),
        "desc": desc,
        "question": v["question"],
        "url": v["source"],
        "nearestAnchor": {"id": "SSD-" + near, "m": int(dists[near])} if near else None,
        "programs": [{
            "id": p["item_id"], "name": p["name"], "topic": p["topic"], "group": p["group"],
            "status": p["status"], "eligibility": p["eligibility"], "price": p["price"],
            "start": p["start"], "end": p["end"], "schedule": p["schedule"], "note": p["note"],
            "url": p["url"], "past": p["group"] in PAST,
        } for p in progs],
    })

for a in anchors:
    places.append({
        "id": "SSD-" + a["id"],
        "fields": [], "alwaysOpen": False, "verified": True,
        "name": a["name"],
        "cat": "bread",
        "district": a["district"],
        "address": a["address"],
        "lat": num(a["lat"]), "lng": num(a["lon"]),
        "stay": 40,
        "hoursText": "", "open": None, "close": None, "closed": [],
        "indoor": True, "kids": True, "fee": "", "access": "일반", "visitable": True,
        "desc": "대전 대표 빵집 성심당. 과학 여행 중 점심·간식으로 들르기 좋아요. 주말에는 대기 줄이 길 수 있어요.",
        "question": "빵이 부풀어 오르는 건 효모가 무엇을 만들어 내기 때문일까요?",
        "url": a["source"], "nearestAnchor": None, "programs": [], "anchor": True,
    })

for e in EXTRA:
    places.append({"hoursText": "", "open": None, "close": None, "closed": [], "alwaysOpen": False,
                   "fee": "", "access": "일반", "visitable": True, "question": "", "nearestAnchor": None,
                   "programs": [], "verified": False, **e,
                   "hoursText": "상시 개방" if e.get("alwaysOpen") else (f"{e['open']}~{e['close']}" if e.get("open") else "")})

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({"asOf": items[next(iter(items))]["as_of"], "places": places},
                          ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(places)} places → {OUT}  (좌표 없음: "
      f"{', '.join(p['name'] for p in places if p['lat'] is None)})")
