// GitHub Pages는 main 브랜치 최상위 폴더를 그대로 서비스하므로,
// 정적 빌드 결과를 최상위에 복사한다. 실행 후 변경분을 커밋·푸시하면 사이트에 반영된다.
import { execSync } from "node:child_process";
import { cpSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUTS = [
  "index.html",
  "404.html",
  "favicon.svg",
  "robots.txt",
  "site-assets",
  "create",
  "planner",
  "saved",
  "review",
  "trip-mode",
];

rmSync(path.join(root, "dist"), { recursive: true, force: true });
execSync("npx vite build --config vite.pages.config.ts", { cwd: root, stdio: "inherit" });

// /planner는 주소의 ?tab, ?t(공유 일정)에 따라 화면이 달라져 미리 만든 본문과 어긋난다.
// 그래서 본문이 비어 있는 404.html(플래너 기준으로 생성)을 그대로 쓴다.
cpSync(
  path.join(root, "dist", "client", "404.html"),
  path.join(root, "dist", "client", "planner", "index.html"),
);

for (const name of OUTPUTS) {
  rmSync(path.join(root, name), { recursive: true, force: true });
  cpSync(path.join(root, "dist", "client", name), path.join(root, name), { recursive: true });
}
writeFileSync(path.join(root, ".nojekyll"), "");
rmSync(path.join(root, "dist"), { recursive: true, force: true });
console.log("GitHub Pages 파일을 만들었습니다. 커밋하고 푸시하면 반영됩니다.");
