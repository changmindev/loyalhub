import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import ErrorBoundary from "./ErrorBoundary";

/**
 * 이 경계가 필요했던 이유는 실제 사고에서 나왔다.
 * 설정 화면이 컴포넌트를 import 없이 써서, 조회가 실패하는 순간
 * ReferenceError 가 나고 React 가 트리 전체를 언마운트했다 — 흰 화면(D-22).
 *
 * 원인은 고쳤지만 같은 종류의 실수는 또 날 수 있다.
 * 그때 고장 범위가 화면 하나로 묶이는지를 여기서 고정한다.
 *
 * React 는 잡힌 에러도 콘솔에 찍는다. 테스트 출력이 에러로 뒤덮이면
 * 진짜 실패를 못 알아보므로 이 파일에서만 조용히 시킨다.
 */
// React 18 개발 빌드는 잡힌 에러를 window 'error' 이벤트로도 한 번 더 던지고,
// jsdom 은 그걸 console 을 거치지 않고 직접 스택으로 찍는다.
// console.error 만 막아서는 출력이 계속 뒤덮여서 이벤트 쪽도 같이 막는다.
const swallowWindowError = (e: ErrorEvent) => e.preventDefault();

const silenceReactErrorLog = () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  window.addEventListener("error", swallowWindowError);
};

afterEach(() => {
  vi.restoreAllMocks();
  window.removeEventListener("error", swallowWindowError);
});

const Boom = ({ message }: { message: string }) => {
  throw new Error(message);
};

describe("ErrorBoundary", () => {
  it("에러가 없으면 자식을 그대로 보여준다", () => {
    render(
      <ErrorBoundary>
        <p>정상 화면</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("정상 화면")).toBeInTheDocument();
    expect(screen.queryByTestId("error-boundary")).not.toBeInTheDocument();
  });

  it("자식이 렌더 중 던지면 흰 화면 대신 안내를 보여준다", () => {
    silenceReactErrorLog();
    render(
      <ErrorBoundary>
        <Boom message="QueryErrorNotice is not defined" />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId("error-boundary")).toBeInTheDocument();
    expect(screen.getByText("화면을 표시하지 못했습니다")).toBeInTheDocument();
    // 재시도 경로가 없으면 사용자는 갇힌다.
    expect(screen.getByTestId("error-boundary-reload")).toBeInTheDocument();
  });

  it("원인 메시지를 화면에 남긴다 — 조용히 삼키면 추적이 불가능하다", () => {
    silenceReactErrorLog();
    render(
      <ErrorBoundary>
        <Boom message="lastVisit is not a function" />
      </ErrorBoundary>,
    );
    expect(screen.getByText("lastVisit is not a function")).toBeInTheDocument();
  });

  it("스크린리더가 알 수 있도록 role=alert 로 알린다", () => {
    silenceReactErrorLog();
    render(
      <ErrorBoundary>
        <Boom message="boom" />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("다른 화면으로 이동하면 안내를 거두고 그 화면을 보여준다 (D-25)", () => {
    silenceReactErrorLog();
    // App 의 RouteErrorBoundary 와 같은 구성: 경로를 resetKey 로 넘긴다.
    const Bounded = ({ children }: { children: JSX.Element }) => {
      const { pathname } = useLocation();
      return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
    };
    render(
      <MemoryRouter initialEntries={["/settings"]}>
        <Bounded>
          <Routes>
            <Route path="/settings" element={<Boom message="boom" />} />
            <Route path="/" element={<p>대시보드</p>} />
          </Routes>
        </Bounded>
        {/* 하단 네비게이션 역할 — 경계 바깥에 있어야 살아남는다 */}
        <Link to="/">홈</Link>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("error-boundary")).toBeInTheDocument();

    fireEvent.click(screen.getByText("홈"));

    expect(screen.queryByTestId("error-boundary")).not.toBeInTheDocument();
    expect(screen.getByText("대시보드")).toBeInTheDocument();
  });
});
