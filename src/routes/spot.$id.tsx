import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SpotDetail } from "@/components/trip/spot-detail";
import { pageHead } from "@/lib/trip";
export const Route = createFileRoute("/spot/$id")({
  head: () => pageHead("장소 상세", "운영시간, 프로그램, 현장 미션을 확인하세요."),
  component: SpotPage,
});
function SpotPage() {
  const { id } = Route.useParams();
  return (
    <main className="page-container max-w-xl">
      <Link to="/planner" className="text-link mb-5">
        <ArrowLeft size={14} />
        여행 지도로 돌아가기
      </Link>
      <section className="review-card">
        <SpotDetail id={id} />
      </section>
    </main>
  );
}
