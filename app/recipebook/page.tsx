"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { supabase, SavedRecipe } from "@/lib/supabase";
import { difficultyColor } from "@/components/RecipeCard";

export default function RecipeBook() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterDiff, setFilterDiff] = useState("전체");
  const [filterTag, setFilterTag] = useState("전체");
  const [sort, setSort] = useState<"recent" | "name">("recent");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editMemo, setEditMemo] = useState("");

  useEffect(() => {
    if (!authLoading && !user) router.replace("/auth?returnTo=/recipebook");
  }, [authLoading, user, router]);

  const fetchRecipes = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("saved_recipes")
      .select("*")
      .eq("user_id", user.id)
      .order("saved_at", { ascending: false });
    if (error) {
      console.error("레시피 목록 로드 실패:", error.message);
    }
    setRecipes(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (user) fetchRecipes();
  }, [user, fetchRecipes]);

  async function deleteRecipe(id: string) {
    if (!user) return;
    if (!confirm("이 레시피를 삭제할까요?")) return;
    const { error } = await supabase
      .from("saved_recipes")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) {
      console.error("레시피 삭제 실패:", error.message);
      return;
    }
    setRecipes((prev) => prev.filter((r) => r.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  async function saveMemo(id: string) {
    if (!user) return;
    const { error } = await supabase
      .from("saved_recipes")
      .update({ memo: editMemo })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) {
      console.error("메모 저장 실패:", error.message);
      return;
    }
    setRecipes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, memo: editMemo } : r))
    );
  }

  // 모든 태그 수집
  const allTags = ["전체", ...Array.from(new Set(recipes.flatMap((r) => r.tags ?? [])))];

  // 필터 + 검색 + 정렬
  const filtered = recipes
    .filter((r) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        (r.ingredients as string[]).some((i) => i.toLowerCase().includes(q));
      const matchDiff = filterDiff === "전체" || r.difficulty === filterDiff;
      const matchTag =
        filterTag === "전체" || (r.tags as string[]).includes(filterTag);
      return matchSearch && matchDiff && matchTag;
    })
    .sort((a, b) =>
      sort === "recent"
        ? new Date(b.saved_at).getTime() - new Date(a.saved_at).getTime()
        : a.title.localeCompare(b.title)
    );

  const selected = recipes.find((r) => r.id === selectedId) ?? null;

  if (authLoading || loading) {
    return (
      <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-20 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
        <span>레시피를 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">나의 레시피북</h2>
          <p className="text-sm text-gray-500 mt-0.5">저장한 레시피 <span className="font-semibold text-gray-700">{recipes.length}개</span></p>
        </div>
        <button
          onClick={() => router.push("/")}
          className="text-sm bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white px-3 py-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          aria-label="새 레시피 만들기"
        >
          + 새 레시피
        </button>
      </div>

      {/* 검색 */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="레시피명 또는 재료명으로 검색"
          aria-label="레시피 검색"
          className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
        />
      </div>

      {/* 필터 + 정렬 */}
      <div className="flex flex-wrap gap-2 items-center">
        <select
          value={filterDiff}
          onChange={(e) => setFilterDiff(e.target.value)}
          aria-label="난이도 필터"
          className="border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-blue-400"
        >
          {["전체", "쉬움", "보통", "어려움"].map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <div className="flex gap-1 flex-wrap" role="group" aria-label="태그 필터">
          {allTags.slice(0, 6).map((tag) => (
            <button
              key={tag}
              onClick={() => setFilterTag(tag)}
              aria-pressed={filterTag === tag}
              className={`px-2.5 py-1.5 rounded-full text-xs font-medium border transition-colors focus:outline-none focus:ring-1 focus:ring-blue-400 ${
                filterTag === tag
                  ? "bg-blue-500 text-white border-blue-500"
                  : "bg-white text-gray-500 border-gray-200 hover:border-blue-300 hover:bg-blue-50"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1" role="group" aria-label="정렬 방식">
          <button
            onClick={() => setSort("recent")}
            aria-pressed={sort === "recent"}
            className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors focus:outline-none focus:ring-1 focus:ring-gray-400 ${sort === "recent" ? "bg-gray-700 text-white border-gray-700" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
          >
            최근순
          </button>
          <button
            onClick={() => setSort("name")}
            aria-pressed={sort === "name"}
            className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors focus:outline-none focus:ring-1 focus:ring-gray-400 ${sort === "name" ? "bg-gray-700 text-white border-gray-700" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
          >
            이름순
          </button>
        </div>
      </div>

      {/* 목록 없음 */}
      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400 space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center text-3xl mx-auto" aria-hidden="true">
            {recipes.length === 0 ? "🍽" : "🔍"}
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-gray-600">
              {recipes.length === 0 ? "아직 저장된 레시피가 없습니다." : "검색 결과가 없습니다."}
            </p>
            <p className="text-sm text-gray-400">
              {recipes.length === 0
                ? "냉장고 사진을 찍어 첫 레시피를 만들어보세요."
                : "다른 검색어나 필터를 사용해보세요."}
            </p>
          </div>
          {recipes.length === 0 && (
            <button
              onClick={() => router.push("/")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 px-4 py-2.5 rounded-lg transition-colors mt-2"
            >
              첫 레시피 만들기
            </button>
          )}
          {recipes.length > 0 && search && (
            <button
              onClick={() => { setSearch(""); setFilterDiff("전체"); setFilterTag("전체"); }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 px-4 py-2.5 rounded-lg transition-colors mt-2"
            >
              필터 초기화
            </button>
          )}
        </div>
      )}

      {/* 그리드 카드 */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map((recipe) => (
          <div
            key={recipe.id}
            onClick={() => {
              setSelectedId(recipe.id);
              setEditMemo(recipe.memo ?? "");
            }}
            className="bg-white border border-gray-200 rounded-2xl p-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all space-y-2"
          >
            <h3 className="font-bold text-gray-800 text-sm leading-snug">{recipe.title}</h3>
            <div className="flex gap-1 flex-wrap">
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">⏱ {recipe.time_min}분</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${difficultyColor[recipe.difficulty] ?? "bg-gray-100 text-gray-500"}`}>
                {recipe.difficulty}
              </span>
            </div>
            {(recipe.tags as string[]).length > 0 && (
              <div className="flex gap-1 flex-wrap">
                {(recipe.tags as string[]).slice(0, 3).map((tag) => (
                  <span key={tag} className="text-xs text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-400">
              {new Date(recipe.saved_at).toLocaleDateString("ko-KR")}
            </p>
          </div>
        ))}
      </div>

      {/* 상세 모달 */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.title} 상세 정보`}
          className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] sm:max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 모달 헤더 - sticky */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-start justify-between rounded-t-2xl z-10">
              <h3 className="text-lg font-bold text-gray-800 pr-4 leading-snug">{selected.title}</h3>
              <button
                onClick={() => setSelectedId(null)}
                className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400"
                aria-label="모달 닫기"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* 모달 내용 */}
            <div className="p-5 space-y-4">
              <p className="text-sm text-gray-500">{selected.description}</p>

              <div className="flex gap-2 text-xs flex-wrap">
                <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">조리 {selected.time_min}분</span>
                <span className={`px-2.5 py-1 rounded-full ${difficultyColor[selected.difficulty] ?? "bg-gray-100 text-gray-600"}`}>{selected.difficulty}</span>
                <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{selected.servings}인분</span>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-700 mb-1.5">재료</p>
                <div className="flex flex-wrap gap-1">
                  {(selected.ingredients as string[]).map((item, i) => (
                    <span key={i} className="text-xs bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded-full">{item}</span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">조리 순서</p>
                <ol className="space-y-2">
                  {(selected.steps as string[]).map((step, i) => (
                    <li key={i} className="text-sm text-gray-600 flex gap-2.5">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-xs flex items-center justify-center font-bold" aria-hidden="true">{i + 1}</span>
                      <span>{step.replace(/^\d+\.\s*/, "")}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {selected.tip && (
                <div className="bg-yellow-50 border border-yellow-100 rounded-xl px-3 py-2.5 text-sm text-yellow-800" role="note">
                  <span className="font-semibold">팁:</span> {selected.tip}
                </div>
              )}

              {/* 메모 */}
              <div className="space-y-2 pt-1 border-t border-gray-100">
                <p className="text-sm font-semibold text-gray-700">메모</p>
                <textarea
                  value={editMemo}
                  onChange={(e) => setEditMemo(e.target.value)}
                  placeholder="후기, 변형 레시피, 주의사항 등을 기록해보세요."
                  rows={3}
                  aria-label="레시피 메모 편집"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 resize-none"
                />
                <button
                  onClick={() => saveMemo(selected.id)}
                  className="w-full py-2 border border-blue-200 text-blue-600 hover:bg-blue-50 active:bg-blue-100 rounded-xl text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-1"
                  aria-label="메모 저장"
                >
                  메모 저장하기
                </button>
              </div>

              <div className="pt-1 border-t border-gray-100">
                <button
                  onClick={() => deleteRecipe(selected.id)}
                  className="w-full py-2.5 border border-red-200 text-red-500 hover:bg-red-50 active:bg-red-100 rounded-xl text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-red-300 focus:ring-offset-1"
                  aria-label={`${selected.title} 레시피 삭제`}
                >
                  레시피 삭제
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
