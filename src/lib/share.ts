import { toast } from "sonner";
import { encodeShare, tripText } from "@/lib/trip";

export function shareUrl(prefs: Parameters<typeof encodeShare>[0]["prefs"], days: string[][]) {
  return `${location.origin}${import.meta.env.BASE_URL}planner?t=${encodeShare({ prefs, days })}`;
}
export async function shareTrip(name: string, prefs: Parameters<typeof encodeShare>[0]["prefs"], days: string[][]) {
  const url = shareUrl(prefs, days);
  if (navigator.share) {
    try {
      await navigator.share({ title: name, text: tripText(name, prefs, days), url });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast.success("공유 링크를 복사했어요", { description: "받는 사람이 열면 같은 일정이 그대로 보여요." });
  } catch {
    window.prompt("이 링크를 복사해 공유하세요", url);
  }
}
