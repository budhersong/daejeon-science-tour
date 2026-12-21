// GitHub Pages(https://budhersong.github.io/daejeon-science-tour/)용 정적 빌드 설정.
// Lovable 배포는 vite.config.ts를 그대로 사용한다. 실행: npm run build:pages
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const BASE = "/daejeon-science-tour/";
const PAGES = ["/", "/create", "/planner", "/saved", "/review", "/trip-mode"];

export default defineConfig({
  nitro: false,
  // 최상위 assets/ 폴더는 nitro가 서버 자산으로 읽어 일반 빌드가 깨지므로 다른 이름을 쓴다.
  vite: { base: BASE, build: { assetsDir: "site-assets" } },
  tanstackStart: {
    server: { entry: "server" },
    router: { basepath: BASE },
    pages: PAGES.map((path) => ({ path, prerender: { enabled: true } })),
    prerender: {
      enabled: true,
      crawlLinks: false,
      autoStaticPathsDiscovery: false,
      autoSubfolderIndex: true,
      failOnError: true,
    },
    // 미리 만들지 않은 주소(/spot/:id 등)는 404.html이 앱을 띄워 처리한다.
    spa: { enabled: true, maskPath: "/planner?shell", prerender: { outputPath: "/404.html" } },
  },
});
