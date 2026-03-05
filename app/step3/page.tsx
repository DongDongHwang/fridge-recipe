"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Recipe } from "@/components/RecipeCard";

const PRESET_TAGS = ["#간단", "#다이어트", "#든든", "#건강", "#야식", "#도시락"];

export default function Step3() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState("");
  const [memo, setMemo] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = sessionStorage.getItem("savedRecipe");
    if (stored) {
      try {
        setRecipe(JSON.parse(stored));
      } catch {
        setRecipe(null);
      }
    }
  }, []);

  // 로그인 안 됐으면 auth 페이지로
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth?returnTo=/step3");
    }
  }, [authLoading, user, router]);

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function addCustomTag() {
    const t = customTag.trim();
    if (!t) return;
    const formatted = t.startsWith("#") ? t : `#${t}`;
    if (!tags.includes(formatted)) setTags((prev) => [...prev, formatted]);
    setCustomTag("");
  }

  async function handleSave() {
    if (!recipe || !user) return;
    setSaving(true);
    setError("");

    // 중복 확인
    const { data: existing, error: selectError } = await supabase
      .from("saved_recipes")
      .select("id")
      .eq("user_id", user.id)
      .eq("title", recipe.title)
      .maybeSingle();

    if (selectError) {
      setError("중복 확인 중 오류가 발생했습니다: " + selectError.message);
      setSaving(false);
      return;
    }

    if (existing) {
      const overwrite = confirm(`"${recipe.title}"이 이미 저장되어 있습니다. 덮어쓸까요?`);
      if (!overwrite) {
        setSaving(false);
        return;
      }
      const { error: deleteError } = await supabase
        .from("saved_recipes")
        .delete()
        .eq("id", existing.id)
        .eq("user_id", user.id);
      if (deleteError) {
        setError("기존 레시피 삭제 중 오류가 발생했습니다: " + deleteError.message);
        setSaving(false);
        return;
      }
    }

    const { error: insertError } = await supabase.from("saved_recipes").insert({
      user_id: user.id,
      title: recipe.title,
      description: recipe.description ?? "",
      time_min: parseInt(recipe.time, 10) || 0,
      difficulty: recipe.difficulty,
      servings: recipe.servings,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      tip: recipe.tip ?? null,
      tags,
      memo,
    });

    if (insertError) {
      setError("저장에 실패했습니다: " + insertError.message);
    } else {
      setSaved(true);
      sessionStorage.removeItem("savedRecipe");
    }
    setSaving(false);
  }

  if (authLoading) {
    return (
      <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-20 text-gray-400">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
        <span>로그인 확인 중...</span>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="space-y-4">
        <div role="alert" className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 space-y-2">
          <p className="text-yellow-800 font-medium text-sm">저장할 레시피가 없습니다.</p>
          <p className="text-yellow-700 text-sm">2단계로 돌아가서 마음에 드는 레시피를 선택해주세요.</p>
        </div>
        <button
          onClick={() => router.push("/step2")}
          className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl transition-colors"
        >
          레시피 선택하러 가기
        </button>
        <button
          onClick={() => router.push("/")}
          className="w-full py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-medium rounded-xl transition-colors text-sm"
        >
          처음부터 시작하기
        </button>
      </div>
    );
  }

  if (saved) {
    return (
      <div className="space-y-6 text-center">
        <div className="py-10 space-y-3">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto" aria-hidden="true">
            <svg className="w-8 h-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800">레시피 저장 완료!</h2>
          <p className="text-gray-500 text-sm">
            <span className="font-semibold text-gray-700">{recipe.title}</span>이(가) 레시피북에 저장됐습니다.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push("/recipebook")}
            className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          >
            레시피북 보기
          </button>
          <button
            onClick={() => router.push("/")}
            className="flex-1 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-medium rounded-xl transition-colors text-sm"
          >
            처음으로
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-1">레시피 저장</h2>
        <p className="text-gray-500 text-sm">태그와 메모를 추가하고 레시피북에 저장하세요.</p>
      </div>

      {/* Step indicator */}
      <nav aria-label="진행 단계" className="flex items-center gap-0 bg-gray-50 border border-gray-200 rounded-xl p-1">
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 text-gray-400">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-green-100 text-green-600 font-bold text-xs flex-shrink-0" aria-label="완료">✓</span>
          <span className="text-sm whitespace-nowrap hidden sm:inline text-green-600">재료 인식</span>
        </div>
        <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 text-gray-400">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-green-100 text-green-600 font-bold text-xs flex-shrink-0" aria-label="완료">✓</span>
          <span className="text-sm whitespace-nowrap hidden sm:inline text-green-600">레시피 추천</span>
        </div>
        <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 rounded-lg bg-blue-500 text-white">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white text-blue-600 font-bold text-xs flex-shrink-0">3</span>
          <span className="font-semibold text-sm whitespace-nowrap">저장</span>
        </div>
      </nav>

      {/* 레시피 요약 */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
        <h3 className="text-lg font-bold text-gray-800">{recipe.title}</h3>
        <p className="text-sm text-gray-500">{recipe.description}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">조리 {recipe.time}분</span>
          <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{recipe.difficulty}</span>
          <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{recipe.servings}인분</span>
        </div>
        <div className="flex flex-wrap gap-1" aria-label="레시피 재료">
          {recipe.ingredients.map((item, i) => (
            <span key={i} className="text-xs bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded-full">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* 태그 선택 */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
        <div>
          <h4 className="text-sm font-semibold text-gray-700">태그 선택</h4>
          <p className="text-xs text-gray-400 mt-0.5">여러 개 선택 가능합니다</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="태그 선택">
          {PRESET_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              aria-pressed={tags.includes(tag)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1 ${
                tags.includes(tag)
                  ? "bg-blue-500 text-white border-blue-500"
                  : "bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:bg-blue-50"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
        {/* 선택된 커스텀 태그 */}
        {tags.filter((t) => !PRESET_TAGS.includes(t)).length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="추가한 커스텀 태그">
            {tags.filter((t) => !PRESET_TAGS.includes(t)).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm bg-blue-500 text-white"
              >
                {tag}
                <button
                  onClick={() => toggleTag(tag)}
                  className="w-4 h-4 flex items-center justify-center hover:opacity-70 rounded-full hover:bg-blue-600 transition-colors"
                  aria-label={`${tag} 태그 삭제`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        {/* 커스텀 태그 입력 */}
        <div className="flex gap-2">
          <input
            type="text"
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomTag()}
            placeholder="태그 직접 입력 (예: 매운맛)"
            aria-label="커스텀 태그 입력"
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
          />
          <button
            onClick={addCustomTag}
            className="min-w-[64px] px-3 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-sm font-medium transition-colors"
            aria-label="태그 추가"
          >
            + 추가
          </button>
        </div>
      </div>

      {/* 메모 */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-2">
        <div>
          <h4 className="text-sm font-semibold text-gray-700">메모</h4>
          <p className="text-xs text-gray-400 mt-0.5">선택 사항입니다</p>
        </div>
        <textarea
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="만들어본 후기, 변형 레시피, 주의사항 등 자유롭게 적어보세요."
          rows={3}
          aria-label="레시피 메모"
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 resize-none"
        />
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3.5 text-sm space-y-1">
          <p className="font-medium">저장에 실패했습니다.</p>
          <p className="text-red-600 text-xs">{error}</p>
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-3.5 bg-green-500 hover:bg-green-600 active:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
        aria-label={saving ? "저장 중입니다" : "레시피북에 저장"}
        aria-busy={saving}
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            저장 중...
          </span>
        ) : "레시피북에 저장하기"}
      </button>

      <button
        onClick={() => router.push("/step2")}
        className="w-full py-3 border border-gray-200 hover:bg-gray-50 active:bg-gray-100 text-gray-600 font-medium rounded-xl transition-colors text-sm"
      >
        다른 레시피 선택하기
      </button>
    </div>
  );
}
