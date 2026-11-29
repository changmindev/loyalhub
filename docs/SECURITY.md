# 보안 점검

2026-09-12 점검, 3절은 2026-11-10 재확인, 1·3·4절은 2026-11-29 코드와 다시 대조. 데모 앱이지만 **공개 저장소 + 공개 배포**라서, 실제로 노출되는 것만 다룹니다.
"점검했더니 문제 없었다"도 결론이므로 같이 적습니다.

---

## 1. 응답 헤더

점검 전 배포본에는 `Strict-Transport-Security` 하나만 있었습니다(Vercel 기본).
`vercel.json` 에 나머지를 추가했습니다.

| 헤더 | 값 | 막는 것 |
|---|---|---|
| `Content-Security-Policy` | 아래 참고 | 주입된 스크립트의 실행·유출 경로 |
| `X-Frame-Options` / `frame-ancestors` | `DENY` / `'none'` | 클릭재킹 — 관리 화면이 남의 페이지에 끼워지는 것 |
| `X-Content-Type-Options` | `nosniff` | MIME 스니핑으로 업로드물이 스크립트로 실행되는 것 |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | 외부로 나갈 때 경로·쿼리가 새는 것 |
| `Permissions-Policy` | 카메라·마이크·위치 등 전부 `()` | 쓰지 않는 기기 권한을 원천 차단 |
| `Cross-Origin-Opener-Policy` | `same-origin` | 창 참조를 통한 교차 출처 간섭 |

CSP 를 이렇게 잡은 이유:

- `script-src 'self'` — Vite 빌드는 스크립트를 전부 외부 파일로 뽑아내므로
  인라인 스크립트가 없습니다. `'unsafe-inline'` 을 열 이유가 없습니다.
- `style-src 'unsafe-inline'` — **여기는 열어야 합니다.** Radix 가 팝오버·토스트 위치를
  `style` 속성으로 계산해 넣습니다. 막으면 레이아웃이 깨집니다.
  스타일 인라인은 스크립트 인라인과 위험도가 다릅니다.
- `style-src`·`font-src` 에 Google Fonts 두 도메인 — 웹폰트를 불러오기 때문입니다.
  처음 CSP 를 넣을 때 빠뜨려서 폰트가 막혔고, 2026-09-16 에 이 두 도메인만 추가했습니다.
  스크립트 출처는 그대로 `'self'` 하나입니다.
- `connect-src` 에 `*.supabase.co` — 환경변수를 넣어 실제 DB 에 붙이는 경우를 위해 열어둡니다.
  데모 모드에서는 아무 데도 요청하지 않습니다.

---

## 2. 개발 서버 노출

`vite.config.ts` 의 `server.host` 가 `"::"` 였습니다 — **모든 네트워크 인터페이스**에 열립니다.
AI 빌더가 자기 미리보기용으로 넣은 기본값입니다.

업그레이드 전에는 두 가지가 각 메이저의 최신 패치(`vite@5.4.21`)에서도 남아 있었습니다 —
**esbuild**(임의의 웹사이트가 개발 서버에 요청을 보내 응답을 읽을 수 있음), **vite 5**(최적화
의존성 `.map` 처리의 경로 순회). 2026-11-10 `vite@8`·`esbuild` 최신으로 올려 둘 다 해소했습니다
(아래 3절). 루프백(`127.0.0.1`) 바인딩은 그와 별개로 유지합니다 — 노출면을 한 번 더 줄여 두는
것이라, 버전을 올렸다고 다시 느슨하게 할 이유가 없습니다.
카페·코워킹에서 `npm run dev` 를 켜두는 것과, 같은 Wi-Fi 에 파일을 열어두는 것은 다릅니다.

다른 기기에서 확인해야 할 때만 `npm run dev -- --host` 로 엽니다.

---

## 3. 알려진 취약점 — 고치지 않기로 한 것

`npm audit` 결과는 시간이 지나면 새 권고가 붙어 달라집니다. 그래서 날짜를 같이 적습니다.

| 시점 | 건수 | 비고 |
|---|---|---|
| 2026-09-12 | 6건 (high 1 · moderate 5) | 최초 정리 |
| 2026-11-10 | 21건 (critical 2 · high 4 · moderate 15) | 그 사이 새 권고가 붙음 |
| 2026-11-10 1차 정리 후 | 14건 (critical 2 · high 1 · moderate 11) | 메이저를 올리지 않는 범위만 적용 |
| 2026-11-10 2차 정리 후 | **2건 (moderate, `react-router` 계열만)** | `vite`·`vitest` 메이저 업그레이드 + `minimatch` 오버라이드 |
| 2026-11-29 재실행 | **2건 (moderate, `react-router` 계열만)** | 변동 없음 — 같은 2건 |

1차 정리:

- `npm audit fix`(메이저를 올리지 않는 범위) — `brace-expansion` · `glob` · `source-map-js` · `sucrase` 해소
- 쓰지 않는 의존성 삭제 — `zod` · `@hookform/resolvers` · `@tailwindcss/typography`.
  `src` 와 `tailwind.config.ts` 어디에서도 쓰지 않았고(AI 빌더 기본 구성),
  지운 뒤에도 빌드 결과물 해시가 그대로라 배포물에는 원래 들어가지 않던 것입니다

2차 정리(같은 날, 메이저 업그레이드):

- `vite` 5 → 8, `vitest` 3 → 5, `@vitejs/plugin-react-swc` 3 → 4, `jsdom` 20 → 27(Node 엔진
  요구치가 더 느슨한 버전으로 — 28 이상은 CI 러너와 어긋날 수 있어 피함).
  `vitest@5` 의 `Assertion<R, T>` 타입과 `@testing-library/jest-dom@7` 의 타입 보강이 아직
  안 맞아(둘 다 2026-11 최신인데도) `src/test/jest-dom.vitest.d.ts` 로 직접 이어 붙였습니다.
  지우는 기준은 그 파일 주석에 적어 뒀습니다.
- `overrides.minimatch` 를 `^11.0.5` 로 고정 — `typescript-eslint` 자체는 최신이고 문제는
  그 아래 전이 의존성인 `minimatch` 의 ReDoS 권고(`>=7.0.0 <11.0.1`)뿐이라, `typescript-eslint`
  를 내리지 않고 `minimatch` 만 올려 해소했습니다

검증: `rm -rf node_modules && npm install` 뒤 lint(0 errors)·typecheck·test(30/30)·build 전부
통과, 빌드 결과물 해시 동일. `npm run build` 의 `vite.config.ts` 포워드 호환 경고(`__dirname`)도
`import.meta.url` 기반으로 같이 고쳤습니다. 미리보기 서버(`vite preview`)로 로그인·대시보드·
단골 목록·고객 상세·쿠폰 발송·설정 6개 화면을 직접 열어 콘솔 에러 0건을 확인했습니다.

남은 2건은 메이저 업그레이드(`react-router-dom` 6 → 7)로만 해소됩니다. 판단은 이렇습니다.

| 패키지 | 등급 | 쓰이는 곳 | 판단 |
|---|---|---|---|
| `react-router-dom` 6.30.6 | moderate | **런타임** | 따로 확인함 — 아래 |

react-router 권고는 두 가지입니다.

- `<Link>`·`useNavigate` 의 백슬래시를 통한 오픈 리다이렉트. 위험하려면 **이동 대상이 사용자 입력**이어야 합니다.
  전부 확인한 결과 이 앱의 이동 대상은 리터럴 경로 아니면 자체 데이터의 `c.id` 뿐이고,
  URL·쿼리·폼 입력이 `navigate()` 로 들어가는 경로는 없습니다.
- SSR 하이드레이션의 `deserializeErrors()`. 이 앱은 서버 렌더링 없이 정적 SPA 로 배포되므로 해당 코드 경로가 없습니다.

수정 버전은 `react-router-dom@7` 로 메이저 업그레이드입니다.
**도달 불가능한 취약점을 위해 라우팅을 갈아엎지 않습니다.** 대신 조건을 적어둡니다 —
이동 대상에 사용자 입력을 넣거나 SSR 을 도입하는 날, 이 결정은 무효입니다.

---

## 4. 점검했고 문제 없던 것

- **XSS** — `innerHTML` · `eval` · `new Function` 사용처 0건.
  `dangerouslySetInnerHTML` 은 **1건** 있습니다 — `src/components/ui/chart.tsx`(AI 빌더가 넣은 차트 컴포넌트)가
  차트 색상 CSS 를 `<style>` 로 넣는 부분입니다. 들어가는 값은 이 컴포넌트를 쓰는 쪽이 넘기는 색상 설정인데,
  지금은 import 하는 화면이 하나도 없어 빌드 결과물에도 포함되지 않습니다(`dist` 에서 해당 코드 0건 확인).
  차트를 실제로 쓰게 되면 색상 값에 사용자 입력이 들어가지 않는지 그때 다시 봐야 합니다.
  예전에 적은 "0건"은 틀린 값이라 정정합니다
- **하드코딩된 시크릿** — 없음. `sms-server.cjs` 도 `process.env` 로만 읽음
- **`.env` 추적** — 안 됨. `.gitignore` 에 있고 `.env.example` 만 올라감
- **`target="_blank"`** — 사용처 0건 (reverse tabnabbing 여지 없음)
- **로그로 개인정보 유출** — `sms.ts` 가 남기는 건 **대상 인원수와 문구**뿐.
  전화번호·이름은 찍지 않음
- **문자 발송 경로** — 데모 모드에서 `fetch`·`XHR` 을 가로채고 발송을 눌러
  **네트워크 요청 0건**을 실측 확인. 실수로 문자가 나갈 경로가 없음

---

## 5. 남은 것

- **`naverApiKey` 를 클라이언트에 저장하는 구조.** 지금은 '데모 범위 밖' 표시가 붙어 있고
  입력값이 localStorage 에만 머무릅니다. 실제 연동을 붙인다면 **키는 서버에 두어야 하고**,
  이 입력칸은 그대로 쓰면 안 됩니다
- **로그인은 데모 인증**입니다. 아무 이메일·비밀번호로 통과하고 `localStorage` 플래그만 봅니다.
  화면에도 밝혀 두었습니다. 실제 인증이 아니므로 **권한 경계로 신뢰하면 안 됩니다**
- Supabase 를 실제로 붙인다면 **RLS 정책이 전제**입니다. anon 키는 공개되는 값이라,
  RLS 없이는 키를 아는 누구나 테이블 전체를 읽습니다
