"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useAnalysis } from "@/context/AnalysisContext";

export default function Nav() {
  const { user, signOut, configured } = useAuth();
  const { isAnalyzing, analysisLabel } = useAnalysis();
  const pathname = usePathname();
  const router = useRouter();

  const [showModal, setShowModal] = useState(false);
  const [pendingHref, setPendingHref] = useState("");

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  function guardedNavigate(href: string, e: React.MouseEvent) {
    if (isAnalyzing) {
      e.preventDefault();
      setPendingHref(href);
      setShowModal(true);
    }
  }

  function confirmLeave() {
    setShowModal(false);
    router.push(pendingHref);
  }

  const linkClass = (href: string) =>
    `text-sm font-medium transition-colors px-2.5 py-1.5 rounded-lg ${
      pathname === href
        ? "text-blue-600 bg-blue-50"
        : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"
    }`;

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2"
            aria-label="홈으로 이동"
            onClick={(e) => guardedNavigate("/", e)}
          >
            <span className="text-xl" aria-hidden="true">🍱</span>
            <span className="font-bold text-gray-800">냉장고 레시피</span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="주요 메뉴">
            {/* 분석 중 인디케이터 */}
            {isAnalyzing && (
              <span className="flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1.5 rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse flex-shrink-0" />
                {analysisLabel || "분석 중..."}
              </span>
            )}

            {user && (
              <>
                <Link
                  href="/recipebook"
                  className={linkClass("/recipebook")}
                  aria-current={pathname === "/recipebook" ? "page" : undefined}
                  onClick={(e) => guardedNavigate("/recipebook", e)}
                >
                  레시피북
                </Link>
                <Link
                  href="/profile"
                  className={linkClass("/profile")}
                  aria-current={pathname === "/profile" ? "page" : undefined}
                  onClick={(e) => guardedNavigate("/profile", e)}
                >
                  프로필
                </Link>
              </>
            )}

            {!configured ? (
              <span className="text-xs text-orange-500 bg-orange-50 border border-orange-200 px-2.5 py-1.5 rounded-lg">
                저장 기능 비활성
              </span>
            ) : user ? (
              <button
                onClick={handleSignOut}
                className="text-sm text-gray-500 hover:text-red-500 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors"
                aria-label="로그아웃"
              >
                로그아웃
              </button>
            ) : (
              <Link
                href="/auth"
                className="text-sm bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
                onClick={(e) => guardedNavigate("/auth", e)}
              >
                로그인
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* 이탈 확인 모달 */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg className="w-5 h-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-base">분석이 진행 중입니다</h3>
                <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                  지금 이동하면 <span className="font-medium text-gray-700">{analysisLabel || "진행 중인 분석"}</span> 결과가 사라집니다.
                  <br />계속 이동할까요?
                </p>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium rounded-xl text-sm transition-colors"
              >
                취소 (계속 분석)
              </button>
              <button
                onClick={confirmLeave}
                className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl text-sm transition-colors"
              >
                이동하기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
