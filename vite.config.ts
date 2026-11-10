import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { fileURLToPath } from "url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    // 🔴 예전에는 "::" 였다 — 모든 네트워크 인터페이스에 열린다는 뜻이다.
    //
    // vite 5(esbuild 0.24 이하)에는 어떤 웹사이트든 개발 서버로 요청을 보내
    // 응답을 읽을 수 있는 취약점이 있었다(GHSA-67mh-4wv8-2f99). 2026-11-10
    // vite 8 로 올려 해소했다(`npm audit` 에서 vite·esbuild 항목 사라짐).
    //
    // 루프백 바인딩은 그와 별개로 유지한다. 노출면을 한 번 더 줄여 두는
    // 것이라, 같은 Wi-Fi 의 누구나가 아니라 이 기기에서만 닿는다. 카페·
    // 코워킹에서 npm run dev 를 켜두는 것과 같은 네트워크에 파일을 열어두는
    // 것은 다른 이야기다.
    //
    // 다른 기기에서 확인해야 하면 그때만 `npm run dev -- --host` 로 연다.
    host: "127.0.0.1",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(dirname, "./src"),
    },
  },
});
