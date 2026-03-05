"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { supabase, SavedRecipe } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading, signOut } = useAuth();
  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/auth?returnTo=/profile");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      supabase
        .from("saved_recipes")
        .select("*")
        .eq("user_id", user.id)
        .then(({ data, error }) => {
          if (error) console.error("프로필 데이터 로드 실패:", error.message);
          setRecipes(data ?? []);
          setLoading(false);
        });
    }
  }, [user]);

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  // 통계 계산 — recipes가 바뀔 때만 재계산
  const stats = useMemo(() => {
    if (recipes.length === 0) return null;

    // 자주 쓰는 재료 Top 5
    const ingredientCount: Record<string, number> = {};
    recipes.forEach((r) => {
      (r.ingredients as string[]).forEach((ing) => {
        const name = ing.split(" ")[0];
        ingredientCount[name] = (ingredientCount[name] ?? 0) + 1;
      });
    });
    const topIngredients = Object.entries(ingredientCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);

    // 조리시간 분포
    const timeGroups = { "15분 이내": 0, "30분 이내": 0, "30분 초과": 0 };
    recipes.forEach((r) => {
      if (r.time_min <= 15) timeGroups["15분 이내"]++;
      else if (r.time_min <= 30) timeGroups["30분 이내"]++;
      else timeGroups["30분 초과"]++;
    });

    // 난이도 분포
    const diffGroups: Record<string, number> = {};
    recipes.forEach((r) => {
      diffGroups[r.difficulty] = (diffGroups[r.difficulty] ?? 0) + 1;
    });
    const topDiff = Object.entries(diffGroups).sort((a, b) => b[1] - a[1])[0];

    return { topIngredients, timeGroups, diffGroups, topDiff };
  }, [recipes]);

  if (authLoading || loading) {
    return (
      <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-20 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
        <span>프로필을 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 프로필 헤더 */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-xl font-bold text-blue-500" aria-hidden="true">
              {user?.email?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div>
              <p className="font-bold text-gray-800 text-sm">{user?.email}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                가입일: {user?.created_at
                  ? new Date(user.created_at).toLocaleDateString("ko-KR")
                  : "-"}
              </p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="text-sm text-gray-500 hover:text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-red-200 transition-colors focus:outline-none focus:ring-2 focus:ring-red-300"
            aria-label="로그아웃"
          >
            로그아웃
          </button>
        </div>

        <div className="flex gap-6 pt-3 border-t border-gray-100">
          <div>
            <p className="text-2xl font-bold text-blue-600">{recipes.length}</p>
            <p className="text-xs text-gray-500 mt-0.5">저장한 레시피</p>
          </div>
          {stats?.topDiff && (
            <div>
              <p className="text-2xl font-bold text-green-600">{stats.topDiff[0]}</p>
              <p className="text-xs text-gray-500 mt-0.5">선호 난이도</p>
            </div>
          )}
          {recipes.length > 0 && (
            <div>
              <p className="text-2xl font-bold text-orange-500">
                {Math.round(recipes.reduce((acc, r) => acc + r.time_min, 0) / recipes.length)}분
              </p>
              <p className="text-xs text-gray-500 mt-0.5">평균 조리시간</p>
            </div>
          )}
        </div>
      </div>

      {stats ? (
        <>
          {/* 자주 쓰는 재료 */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-gray-700">자주 쓰는 재료 Top 5</h3>
            <div className="flex flex-wrap gap-2">
              {stats.topIngredients.map((ing, i) => (
                <span
                  key={ing}
                  className="flex items-center gap-1.5 bg-orange-50 border border-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm font-medium"
                >
                  <span className="text-xs text-orange-400 font-bold">#{i + 1}</span>
                  {ing}
                </span>
              ))}
            </div>
          </div>

          {/* 조리시간 분포 */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-gray-700">선호 조리시간</h3>
            <div className="space-y-2">
              {Object.entries(stats.timeGroups).map(([label, count]) => {
                const pct = recipes.length > 0 ? Math.round((count / recipes.length) * 100) : 0;
                return (
                  <div key={label} className="space-y-0.5">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>{label}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-400 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 난이도 분포 */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-gray-700">난이도 분포</h3>
            <div className="space-y-2">
              {Object.entries(stats.diffGroups).map(([diff, count]) => {
                const pct = Math.round((count / recipes.length) * 100);
                const color =
                  diff === "쉬움" ? "bg-green-400" : diff === "보통" ? "bg-yellow-400" : "bg-red-400";
                return (
                  <div key={diff} className="space-y-0.5">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>{diff}</span>
                      <span>{count}개 ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-12 text-gray-400 space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center text-3xl mx-auto" aria-hidden="true">📊</div>
          <div className="space-y-1">
            <p className="font-semibold text-gray-600">아직 통계가 없습니다.</p>
            <p className="text-sm text-gray-400">레시피를 저장하면 나만의 요리 패턴 통계를 볼 수 있어요.</p>
          </div>
          <button
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 px-4 py-2.5 rounded-lg transition-colors mt-2"
          >
            첫 레시피 만들기
          </button>
        </div>
      )}

      <button
        onClick={() => router.push("/recipebook")}
        className="w-full py-3 border border-gray-200 hover:bg-gray-50 active:bg-gray-100 text-gray-600 font-medium rounded-xl transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2"
      >
        레시피북 보기
      </button>
    </div>
  );
}
