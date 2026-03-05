"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawReturn = searchParams?.get("returnTo") ?? "/";
  const returnTo = rawReturn.startsWith("/") && !rawReturn.startsWith("//") ? rawReturn : "/";
  const { user, signIn, signUp } = useAuth();

  const [tab, setTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (user) router.replace(returnTo);
  }, [user, returnTo, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    if (tab === "signup") {
      const err = await signUp(email, password);
      if (err) {
        setError(err);
      } else {
        setSuccess("가입 확인 이메일을 보냈습니다. 이메일을 확인해주세요.");
      }
    } else {
      const err = await signIn(email, password);
      if (err) {
        setError("이메일 또는 비밀번호가 올바르지 않습니다.");
      } else {
        router.replace(returnTo);
      }
    }
    setLoading(false);
  }

  return (
    <div className="max-w-sm mx-auto mt-8 space-y-6">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center text-3xl mx-auto" aria-hidden="true">🍱</div>
        <h2 className="text-2xl font-bold text-gray-800 mt-3">냉장고 레시피</h2>
        <p className="text-gray-500 text-sm mt-1">
          {tab === "login" ? "로그인하고 나의 레시피를 저장해보세요" : "가입하고 레시피 저장을 시작하세요"}
        </p>
      </div>

      {/* 탭 */}
      <div className="flex rounded-xl overflow-hidden border border-gray-200 bg-gray-50 p-1 gap-1" role="tablist" aria-label="로그인 / 회원가입">
        <button
          role="tab"
          aria-selected={tab === "login"}
          onClick={() => { setTab("login"); setError(""); setSuccess(""); }}
          className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1 ${
            tab === "login" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          로그인
        </button>
        <button
          role="tab"
          aria-selected={tab === "signup"}
          onClick={() => { setTab("signup"); setError(""); setSuccess(""); }}
          className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1 ${
            tab === "signup" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          회원가입
        </button>
      </div>

      {/* 폼 */}
      <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4" aria-label={tab === "login" ? "로그인 폼" : "회원가입 폼"}>
        <div>
          <label htmlFor="auth-email" className="block text-sm font-medium text-gray-700 mb-1.5">이메일</label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@email.com"
            required
            autoComplete="email"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
          />
        </div>
        <div>
          <label htmlFor="auth-password" className="block text-sm font-medium text-gray-700 mb-1.5">비밀번호</label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tab === "signup" ? "6자 이상으로 입력하세요" : "비밀번호 입력"}
            minLength={6}
            required
            autoComplete={tab === "login" ? "current-password" : "new-password"}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
          />
          {tab === "signup" && (
            <p className="text-xs text-gray-400 mt-1">최소 6자 이상 입력해주세요.</p>
          )}
        </div>

        {error && (
          <div role="alert" className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
            <p className="font-medium">{error}</p>
          </div>
        )}
        {success && (
          <div role="status" className="text-green-700 text-sm bg-green-50 border border-green-200 rounded-lg px-3 py-2.5">
            <p className="font-medium">{success}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          aria-busy={loading}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              처리 중...
            </span>
          ) : tab === "login" ? "로그인" : "회원가입"}
        </button>

        {tab === "login" && (
          <p className="text-center text-xs text-gray-400">
            계정이 없으신가요?{" "}
            <button
              type="button"
              onClick={() => { setTab("signup"); setError(""); setSuccess(""); }}
              className="text-blue-500 hover:underline font-medium"
            >
              회원가입
            </button>
          </p>
        )}
      </form>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center py-20 text-gray-400">로딩 중...</div>}>
      <AuthForm />
    </Suspense>
  );
}
