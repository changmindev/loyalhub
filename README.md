# LoyalHub

소상공인용 고객 관리·쿠폰 발송 데모 앱입니다.
화면은 AI 빌더([Lovable](https://lovable.dev))로 세웠고, 그 뒤 QA 관점에서 결함을 찾아 고치고
테스트와 CI 를 붙여 자동화 대상으로 쓸 수 있게 정비했습니다.

- 결함 **25건** 발견 · 23건 수정 — [docs/DEFECTS.md](docs/DEFECTS.md)
- 단위 테스트 **31건** · CI `lint → typecheck → test → build`
- E2E **27건**은 별도 저장소 [loyalhub-e2e](https://github.com/changmindev/loyalhub-e2e) 가 배포본을 대상으로 매일 실행

## 바로 돌려 보기

**https://loyalhub-demo.vercel.app** — 설치 없이 열립니다.
로그인 화면에서 아무 이메일·비밀번호를 넣으면 들어갑니다(데모 인증).

![대시보드 — 데모 데이터로 실행 중](public/og-image.png)

로컬에서 띄우려면(Node 22, `.nvmrc`):

```bash
git clone https://github.com/changmindev/loyalhub.git && cd loyalhub
npm install
npm run dev          # → http://localhost:8080
```

환경변수 없이 바로 뜹니다. Supabase 설정이 없으면 데모 모드로 실행되고,
고객 10명과 쿠폰 이력 5건이 들어 있는 상태로 모든 화면이 동작합니다.
데이터는 브라우저 localStorage 에만 있고 서버로 나가는 요청이 없습니다.

## 함께 보는 저장소

| 저장소 | 역할 |
|---|---|
| **loyalhub** (여기) | 대상 앱. 결함 기록 · 단위 테스트 · E2E 가 의존할 계약(셀렉터·시드) |
| [loyalhub-e2e](https://github.com/changmindev/loyalhub-e2e) | 이 앱의 배포본을 Playwright 로 검증 — 27건, 매일 CI |
| [redmine-qa-platform](https://github.com/changmindev/redmine-qa-platform) | QA 플랫폼. 데모 모드의 예시 이슈가 이 저장소의 결함 25건 |

---

## 먼저 볼 문서

| 문서 | 내용 |
|---|---|
| [docs/DEFECTS.md](docs/DEFECTS.md) | 결함 25건 — 재현 절차 · 기대/실제 · 원인 · 처리 |
| [docs/SECURITY.md](docs/SECURITY.md) | 보안 점검 — 응답 헤더 · 개발 서버 노출 · `npm audit` 잔여분과 고치지 않은 이유 |
| [docs/E2E.md](docs/E2E.md) | 자동화 기준 — localStorage 계약 · 시드 버킷 · 셀렉터 · 실패 주입법 |
| `src/lib/analytics.test.ts` | 분석 로직 단위 테스트 26건 (경계값 · 예외 입력 · 폴백) |
| `src/components/ErrorBoundary.test.tsx` | 렌더 에러가 흰 화면으로 끝나지 않고, 다른 화면으로 빠져나갈 수 있는지 5건 |

---

## 데모 범위 / 범위 밖

어디까지 실제로 동작하고 어디부터 형식만 있는지 먼저 적습니다.

| 동작함 | 범위 밖 |
|---|---|
| 고객 등록·조회·수정, 등급·방문 이력 | 문자·알림톡 실제 발송 (건당 비용 + 발신번호 사전등록) |
| 방문 최신도 기반 세그먼트·위험도 판정 | 실제 인증 (localStorage 데모 로그인) |
| 쿠폰 대상 산정·미리보기·발송 이력 | 네이버 예약 · 카카오 채널 연동 |
| 객단가 기반 고객 가치·캠페인 효과 추정 | 결제 · 생일 자동 추천 · 고객 삭제 |

**문자는 나가지 않습니다.** `sms-server.cjs` 는 참고 구현이고, 필요한 의존성이 없어 실행되지 않습니다.
데모 모드에서는 프런트엔드가 네트워크 요청 자체를 만들지 않으므로 실수로 문자가 나갈 경로가 없습니다.
loyalhub-e2e 가 이 부분을 매일 배포본에서 확인합니다.

---

## 품질 관리

AI 빌더가 만든 코드에는 테스트도 CI도 없었고, 잘못된 상태를 잡아줄 장치도 없었습니다.

**단위 테스트** — 검증할 값이 있는 계산 로직을 화면에서 `lib/` 로 분리한 뒤 관점을 나눠 작성했습니다.

| 관점 | 케이스 |
|---|---|
| 경계값 | 이탈 위험 판정의 `14일 = 안정` / `15일 = 주의` 임계값 위·아래 고정 |
| 예외 입력 | `null` · 파싱 불가 날짜 · 미래 날짜(음수 방지 클램프) |
| 설정값 폴백 | localStorage 값이 없거나 깨졌을 때 기본값 복귀 |

**CI** — `.github/workflows/ci.yml` 에서 push·PR 마다 `lint → typecheck → test → build`.
같은 네 단계를 로컬에서도 그대로 돌릴 수 있습니다.

```bash
npm run lint && npm run typecheck && npm test && npm run build
# Tests  31 passed (31)
```

`typecheck` 를 따로 둔 이유: `vite build` 는 esbuild 로 타입을 벗겨내기만 하고 검사하지 않습니다.
실제로 import 가 빠진 컴포넌트가 lint·test·build 를 모두 통과해 배포까지 간 적이 있습니다(D-22).

**E2E** — 셀렉터(`data-testid`) · 결정적 시드 · 실패 주입 경로를 이 저장소에 갖추고,
테스트는 [loyalhub-e2e](https://github.com/changmindev/loyalhub-e2e) 에 따로 두었습니다.
둘 사이의 계약은 [docs/E2E.md](docs/E2E.md) 에 있습니다.

### 찾아서 고친 것 (대표 5건)

- **에러를 알리려던 컴포넌트가 화면을 지움** — 설정 화면이 `QueryErrorNotice` 를
  import 없이 써서, 조회가 실패하는 순간 `ReferenceError` 로 앱 전체가 흰 화면이 됐습니다.
  E2E 가 검증하려던 실패 주입 경로가 바로 여기였습니다. import 를 고치고, 같은 실수가 다시 나와도
  고장 범위가 화면 하나에 그치도록 `ErrorBoundary` 를 뒀습니다
- **`.env` 없이 클론하면 흰 화면** — import 시점에 `throw` 했습니다. 데모 모드로 전환해 해결
- **실행되지 않는 문자 서버를 주요 기능으로 안내** — 의존성이 없어 `node sms-server.cjs` 가 바로 죽습니다. 기능을 만드는 대신 범위 밖이라고 명시
- **고정 날짜 시드** — 시간이 지나면서 전원이 한 세그먼트로 몰려 대시보드 다섯 칸 중 넷이 항상 0. 상대 날짜로 전환
- **세그먼트 URL 파라미터가 동작하지 않음** — 탭이 쓰기만 하고 읽는 곳이 없어 `?seg=churn` 딥링크가 무효

전체 25건은 [docs/DEFECTS.md](docs/DEFECTS.md) 에 있습니다 (23건 수정 · 1건 부분 대응 · 1건 미수정).
결함마다 재현 절차, 기대와 실제, 원인, 처리를 적었고, 왜 미리 안 보였는지도 같이 남겼습니다.

세 번에 나눠 찾았고 방법이 서로 다릅니다.

| 차수 | 방법 | 건수 |
|---|---|---|
| 1차 | 로컬 dev 서버(Chromium)에서 화면을 조작하며 코드와 대조 | D-01~D-17 |
| 2차 | 1차 수정이 **배포본**에서 실제로 도는지 조작해 확인. 로컬 `lint · test · build` 는 전부 통과한 상태였습니다 | D-18~D-24 |
| 3차 | 결함 문서의 수정 설명을 코드와 대조. "에러 뒤에도 다른 화면으로 나갈 수 있다"가 문서에만 있고 코드엔 없었습니다 | D-25 |

**검증하지 않은 것** — 실제 Supabase 를 연결한 상태의 동작, 화면 컴포넌트의 단위 테스트
(계산 로직과 `ErrorBoundary` 만 단위 테스트가 있고 화면은 E2E 가 봅니다), 로그인·회원가입 외 입력칸의 `label` 연결.

### 고치지 않기로 한 것

고치는 것만큼 안 고치는 판단도 근거를 남깁니다. 조건이 바뀌면 다시 엽니다.

| 항목 | 판단 | 다시 열 조건 |
|---|---|---|
| `npm audit` 2건 (`react-router` moderate) | 이동 대상이 전부 코드 안의 경로라 오픈 리다이렉트에 도달할 수 없고, SSR 이 없어 나머지 1건은 코드 경로 자체가 없음. 라우터 메이저 업그레이드는 하지 않음 | 이동 대상에 사용자 입력을 넣거나 SSR 을 도입할 때 |
| D-17 캠페인 '효과' 막대 | 막대도 추정 재방문도 발송 인원에 비례할 뿐, 측정한 효과가 없음. 고치는 방향이 셋이라 제품 판단으로 보류 | 방향을 정할 때 (DEFECTS.md D-17) |
| 고객 삭제 | 결함이 아니라 미구현. 데모 범위에서 제외 | 실제 데이터를 붙일 때 |

자세한 근거는 [SECURITY.md §3](docs/SECURITY.md#3-알려진-취약점--고치지-않기로-한-것) · [DEFECTS.md](docs/DEFECTS.md) 에 있습니다.

---

## 기술 스택

```
React 18 · TypeScript · Vite          shadcn/ui · Radix · Tailwind
TanStack Query · React Router v6      Supabase (선택 — 없으면 데모 모드)
Vitest · Testing Library              GitHub Actions (lint·typecheck·test·build)
```

Node 버전은 `.nvmrc`(22) 하나로 두고 CI 도 같은 파일을 읽습니다. Vite 8 은 Node 20.19 또는 22.12 이상을 요구합니다.

---

## 실제 데이터로 연결하기 (선택)

```bash
cp .env.example .env   # VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
```

데모 모드는 "환경변수가 없다"는 경우 하나만 뜻합니다. 환경변수가 있는데 요청이 실패하면
데모 데이터로 덮지 않고 에러를 보여줍니다. 실패를 가짜 값으로 가리면
운영에서 DB가 죽어도 화면은 멀쩡해 보이기 때문입니다.

---

## 기타

**인증** — `loyalhub:isLoggedIn` · `loyalhub:user` 기반 데모 인증.
로그인하지 않으면 보호 라우트는 `/login` 으로 보내고, `isReady` 플래그로 hydration 깜빡임을 막습니다.

**배포** — Vercel · https://loyalhub-demo.vercel.app
`vercel.json` 에 SPA 리라이트와 보안 헤더(CSP · 클릭재킹 차단 등)가 있고,
데모 모드라서 환경변수 없이 그대로 배포됩니다.

**스크립트** — `dev` · `build` · `build:dev` · `preview` · `lint` · `typecheck` · `test` · `test:watch`

`npm run dev` 는 `127.0.0.1` 에만 바인딩합니다. 다른 기기에서 확인하려면
`npm run dev -- --host` 로 여세요. 이유는 [SECURITY.md](docs/SECURITY.md) 에 있습니다.
