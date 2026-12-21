import { defineConfig } from "nitro/config";

// 최상위 index.html은 GitHub Pages용 정적 결과물이다. nitro가 이를 앱 템플릿으로
// 자동 인식하면 모든 주소가 이 파일로 응답하므로 끈다.
export default defineConfig({ renderer: false });
