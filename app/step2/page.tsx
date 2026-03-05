"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import RecipeCard, { Recipe } from "@/components/RecipeCard";
import type { Ingredient } from "@/components/IngredientTags";
import { useAnalysis } from "@/context/AnalysisContext";

interface Filters {
  time: string;
  difficulty: string;
  servings: string;
}

function SkeletonCard() {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 animate-pulse">
      <div className="h-5 bg-gray-200 rounded w-2/3" />
      <div className="h-3 bg-gray-100 rounded w-full" />
      <div className="flex gap-2">
        <div className="h-5 bg-gray-100 rounded-full w-16" />
        <div className="h-5 bg-gray-100 rounded-full w-12" />
        <div className="h-5 bg-gray-100 rounded-full w-14" />
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-gray-100 rounded w-1/4" />
        <div className="flex gap-1 flex-wrap">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-5 bg-gray-100 rounded-full w-16" />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-gray-100 rounded w-1/4" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-3 bg-gray-100 rounded w-full" />
        ))}
      </div>
      <div className="h-8 bg-gray-100 rounded-xl" />
    </div>
  );
}

function parseRecipes(text: string): Recipe[] {
  const jsonMatch =
    text.match(/```json\s*([\s\S]*?)```/) ||
    text.match(/```\s*([\s\S]*?)```/) ||
    text.match(/(\{[\s\S]*\})/);

  const raw = jsonMatch ? jsonMatch[1] ?? jsonMatch[0] : text;

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.recipes)) return parsed.recipes;
  } catch {
    // fallthrough
  }

  // 직접 파싱 재시도 (최외곽 JSON 추출)
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1) {
    try {
      const parsed = JSON.parse(text.slice(start, end + 1));
      if (Array.isArray(parsed.recipes)) return parsed.recipes;
    } catch {
      // fallthrough
    }
  }

  return [];
}

export default function Step2() {
  const router = useRouter();
  const { setAnalyzing } = useAnalysis();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [filters, setFilters] = useState<Filters>({
    time: "30분 이내",
    difficulty: "쉬움",
    servings: "2인",
  });
  const [loading, setLoading] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [error, setError] = useState("");
  const [generated, setGenerated] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("ingredients");
    if (stored) {
      try {
        setIngredients(JSON.parse(stored));
      } catch {
        setIngredients([]);
      }
    }
  }, []);

  // 브라우저 새로고침 / 탭 닫기 차단
  useEffect(() => {
    if (!loading) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [loading]);

  // 언마운트 시 fetch abort
  useEffect(() => {
    return () => { abortRef.current?.abort(); };
  }, []);

  // 언마운트 시 분석 상태 초기화
  useEffect(() => {
    return () => { setAnalyzing(false); };
  }, [setAnalyzing]);

  async function generate() {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setAnalyzing(true, "레시피 생성 중");
    setStreamText("");
    setRecipes([]);
    setError("");
    setGenerated(false);

    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients, filters }),
        signal: ctrl.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "요청 실패" }));
        setError(data.error ?? "레시피 생성에 실패했습니다.");
        return;
      }

      if (!res.body) {
        setError("스트림을 읽을 수 없습니다.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      let sseBuffer = "";
      let rafPending = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split("\n");
        sseBuffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content ?? "";
            if (content) {
              accumulated += content;
              if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(() => {
                  setStreamText(accumulated);
                  rafPending = false;
                });
              }
            }
          } catch {
            // 파싱 불가 chunk 무시
          }
        }
      }
      setStreamText(accumulated);

      const parsed = parseRecipes(accumulated);
      if (parsed.length > 0) {
        setRecipes(parsed);
        setGenerated(true);
      } else {
        if (accumulated.trim()) {
          setError("레시피 형식을 파싱하지 못했습니다. 다시 시도해주세요.");
        } else {
          setError("레시피를 생성하지 못했습니다. 재시도해주세요.");
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  }

  function handleSave(recipe: Recipe) {
    sessionStorage.setItem("savedRecipe", JSON.stringify(recipe));
    router.push("/step3");
  }

  const tooFewIngredients = ingredients.length > 0 && ingredients.length < 2;

  return (
    <div className="space-y-6">
      {/* 제목 */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-1">레시피 추천</h2>
        <p className="text-gray-500 text-sm">AI가 보유 재료로 만들 수 있는 레시피를 생성합니다.</p>
      </div>

      {/* Step indicator */}
      <nav aria-label="진행 단계" className="flex items-center gap-0 bg-gray-50 border border-gray-200 rounded-xl p-1">
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 text-gray-400">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-green-100 text-green-600 font-bold text-xs flex-shrink-0" aria-label="완료">✓</span>
          <span className="text-sm whitespace-nowrap hidden sm:inline text-green-600">재료 인식</span>
        </div>
        <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 rounded-lg bg-blue-500 text-white">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white text-blue-600 font-bold text-xs flex-shrink-0">2</span>
          <span className="font-semibold text-sm whitespace-nowrap">레시피 추천</span>
        </div>
        <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 text-gray-400">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-gray-200 text-gray-500 font-bold text-xs flex-shrink-0">3</span>
          <span className="text-sm whitespace-nowrap hidden sm:inline">저장</span>
        </div>
      </nav>

      {/* 재료 없음 */}
      {ingredients.length === 0 && (
        <div role="alert" className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 space-y-3">
          <p className="text-yellow-800 font-medium text-sm">재료 정보가 없습니다.</p>
          <p className="text-yellow-700 text-sm">1단계로 돌아가서 냉장고 사진을 업로드하고 재료를 인식해주세요.</p>
          <button
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-yellow-800 bg-yellow-100 hover:bg-yellow-200 px-4 py-2 rounded-lg transition-colors"
          >
            1단계로 돌아가기
          </button>
        </div>
      )}

      {/* 재료 목록 요약 */}
      {ingredients.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-700">
              인식된 재료 <span className="text-blue-600">{ingredients.length}개</span>
            </span>
            <button
              onClick={() => router.push("/")}
              className="text-xs text-blue-500 hover:text-blue-700 font-medium px-2 py-1 rounded hover:bg-blue-50 transition-colors"
              aria-label="1단계로 돌아가서 재료 수정"
            >
              재료 수정하기
            </button>
          </div>
          <div className="flex flex-wrap gap-1" aria-label="인식된 재료 목록">
            {ingredients.map((item, i) => (
              <span
                key={i}
                className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full"
              >
                {item.name}
                {item.quantity && ` ${item.quantity}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 재료 부족 경고 */}
      {tooFewIngredients && (
        <div role="alert" className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-orange-700 text-sm space-y-3">
          <p className="font-medium">재료가 1개뿐입니다.</p>
          <p>더 정확한 레시피 추천을 위해 재료를 2개 이상 입력해주세요. 1단계로 돌아가서 재료를 추가하거나, 아래 버튼으로 현재 재료로 진행할 수 있습니다.</p>
          <button
            onClick={generate}
            className="text-sm font-medium text-orange-700 bg-orange-100 hover:bg-orange-200 px-4 py-2 rounded-lg transition-colors"
          >
            현재 재료로 추천받기
          </button>
        </div>
      )}

      {/* 필터 */}
      {ingredients.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">레시피 옵션</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="filter-time" className="block text-xs text-gray-500 mb-1.5 font-medium">조리시간</label>
              <select
                id="filter-time"
                value={filters.time}
                onChange={(e) => setFilters((f) => ({ ...f, time: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              >
                <option>15분 이내</option>
                <option>30분 이내</option>
                <option>상관없음</option>
              </select>
            </div>
            <div>
              <label htmlFor="filter-difficulty" className="block text-xs text-gray-500 mb-1.5 font-medium">난이도</label>
              <select
                id="filter-difficulty"
                value={filters.difficulty}
                onChange={(e) => setFilters((f) => ({ ...f, difficulty: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              >
                <option>쉬움</option>
                <option>보통</option>
                <option>어려움</option>
              </select>
            </div>
            <div>
              <label htmlFor="filter-servings" className="block text-xs text-gray-500 mb-1.5 font-medium">인원수</label>
              <select
                id="filter-servings"
                value={filters.servings}
                onChange={(e) => setFilters((f) => ({ ...f, servings: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
              >
                <option>1인</option>
                <option>2인</option>
                <option>4인 이상</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 생성 버튼 */}
      {ingredients.length >= 2 && !loading && (
        <button
          onClick={generate}
          className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          aria-label="선택한 재료와 옵션으로 레시피 생성"
        >
          AI 레시피 생성하기
        </button>
      )}

      {/* 로딩 / 스트리밍 상태 */}
      {loading && (
        <div className="space-y-4">
          <div role="status" aria-live="polite" className="flex items-center gap-3 text-blue-600 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3.5">
            <svg className="animate-spin h-5 w-5 flex-shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <span className="font-medium text-sm">AI가 레시피를 만들고 있어요... 잠시만 기다려주세요</span>
          </div>

          {/* Skeleton 카드 3개 */}
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      )}

      {/* 에러 */}
      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-4 text-sm space-y-3">
          <p className="font-medium">{error}</p>
          <button
            onClick={generate}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 px-4 py-2 rounded-lg transition-colors"
            aria-label="레시피 생성 다시 시도"
          >
            다시 시도하기
          </button>
        </div>
      )}

      {/* 레시피 카드 */}
      {generated && recipes.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-700">추천 레시피 <span className="text-blue-600">{recipes.length}개</span></h3>
            <button
              onClick={generate}
              className="text-sm text-blue-500 hover:text-blue-700 font-medium px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
              aria-label="레시피 다시 생성"
            >
              다시 생성
            </button>
          </div>
          {recipes.map((recipe, i) => (
            <RecipeCard key={i} recipe={recipe} onSave={handleSave} />
          ))}
          <button
            onClick={generate}
            className="w-full py-3 border border-blue-300 hover:bg-blue-50 active:bg-blue-100 text-blue-600 font-medium rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2"
            aria-label="다른 레시피 다시 생성"
          >
            다른 레시피 생성하기
          </button>
        </div>
      )}

      {/* 뒤로 */}
      {!loading && (
        <button
          onClick={() => router.push("/")}
          className="w-full py-3 border border-gray-200 hover:bg-gray-50 active:bg-gray-100 text-gray-600 font-medium rounded-xl transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2"
          aria-label="1단계로 돌아가서 재료 다시 선택"
        >
          재료 다시 선택하기
        </button>
      )}
    </div>
  );
}
