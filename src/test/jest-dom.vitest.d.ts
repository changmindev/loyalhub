// @testing-library/jest-dom@7 의 vitest 타입 보강(`@testing-library/jest-dom/vitest`)이
// vitest 5 의 `Assertion<R, T>`(타입 매개변수 2개)와 맞지 않아 toBeInTheDocument 등이
// 안 보인다 — jest-dom 쪽이 아직 vitest 5 의 새 시그니처를 따라가지 못한 상태다
// (둘 다 2026-11 기준 최신 버전인데도 어긋난다).
//
// jest-dom 이 따라잡으면 이 파일은 지워도 된다: `npm run typecheck` 가 여전히 통과하면서
// 이 파일의 선언이 중복이라는 경고가 뜨는지로 확인한다.
import type { TestingLibraryMatchers } from "@testing-library/jest-dom/matchers";

declare module "vitest" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- 선언 병합 목적, 멤버가 없는 게 정상
  interface Assertion<R, T> extends TestingLibraryMatchers<T, R> {}
}
