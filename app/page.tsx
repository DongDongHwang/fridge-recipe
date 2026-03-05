"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import ImageUploader from "@/components/ImageUploader";
import IngredientTags, { Ingredient } from "@/components/IngredientTags";
import { useAnalysis } from "@/context/AnalysisContext";

export default function Home() {
  const router = useRouter();
  const { setAnalyzing } = useAnalysis();
  const [imageBase64, setImageBase64] = useState<string>("");
  const [preview, setPreview] = useState<string>("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recognized, setRecognized] = useState(false);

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

  // 언마운트 시 분석 상태 초기화
  useEffect(() => {
    return () => { setAnalyzing(false); };
  }, [setAnalyzing]);

  function handleImage(base64: string, previewUrl: string) {
    setImageBase64(base64);
    setPreview(previewUrl);
    setIngredients([]);
    setError("");
    setRecognized(false);
  }

  async function recognize() {
    if (!imageBase64) return;
    setLoading(true);
    setAnalyzing(true, "재료 인식 중");
    setError("");
    setRecognized(false);

    try {
      const res = await fetch("/api/recognize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageBase64 }),
      });

      const data = await res.json();

      if (data.error) {
        setError(data.error);
        setIngredients([]);
      } else {
        setIngredients(data.ingredients ?? []);
        setRecognized(true);
      }
    } catch {
      setError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  }

  function goToStep2() {
    sessionStorage.setItem("ingredients", JSON.stringify(ingredients));
    router.push("/step2");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-1">재료 인식</h2>
        <p className="text-gray-500 text-sm">냉장고 사진을 업로드하면 AI가 식재료를 자동으로 인식합니다.</p>
      </div>

      {/* Step indicator */}
      <nav aria-label="진행 단계" className="flex items-center gap-0 bg-gray-50 border border-gray-200 rounded-xl p-1">
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 rounded-lg bg-blue-500 text-white">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white text-blue-600 font-bold text-xs flex-shrink-0">1</span>
          <span className="font-semibold text-sm whitespace-nowrap">재료 인식</span>
        </div>
        <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 text-gray-400">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-gray-200 text-gray-500 font-bold text-xs flex-shrink-0">2</span>
          <span className="text-sm whitespace-nowrap hidden sm:inline">레시피 추천</span>
        </div>
        <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-2 flex-1 justify-center py-1.5 px-2 text-gray-400">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-gray-200 text-gray-500 font-bold text-xs flex-shrink-0">3</span>
          <span className="text-sm whitespace-nowrap hidden sm:inline">저장</span>
        </div>
      </nav>

      <ImageUploader onImage={handleImage} />

      {preview && (
        <div className="rounded-xl overflow-hidden border border-gray-200 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="업로드된 냉장고 사진"
            className="w-full max-h-72 object-contain"
          />
        </div>
      )}

      {preview && !loading && (
        <button
          onClick={recognize}
          className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          aria-label="업로드한 사진에서 식재료 인식 시작"
        >
          AI로 식재료 인식하기
        </button>
      )}

      {loading && (
        <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-8 text-blue-500 bg-blue-50 rounded-xl border border-blue-100">
          <svg className="animate-spin h-5 w-5 flex-shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          <span className="font-medium">AI가 식재료를 분석하고 있어요...</span>
        </div>
      )}

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3.5 text-sm space-y-2">
          <p className="font-medium">{error}</p>
          <button
            onClick={recognize}
            className="text-red-600 underline underline-offset-2 hover:no-underline font-medium"
          >
            다시 시도하기
          </button>
        </div>
      )}

      {recognized && ingredients.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-700">
              인식된 재료 <span className="text-blue-500 font-bold">{ingredients.length}개</span>
            </h3>
            <button
              onClick={recognize}
              className="text-xs text-gray-400 hover:text-blue-500 transition-colors"
              aria-label="재료 인식 다시 시도"
            >
              다시 인식
            </button>
          </div>
          <IngredientTags ingredients={ingredients} onChange={setIngredients} />
        </div>
      )}

      {recognized && ingredients.length === 0 && !loading && (
        <div role="alert" className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 text-sm space-y-3">
          <p className="text-yellow-800 font-medium">식재료를 인식하지 못했습니다.</p>
          <p className="text-yellow-700">냉장고 안쪽이 잘 보이는 사진으로 다시 시도하거나, 아래에서 재료를 직접 입력해주세요.</p>
          <IngredientTags ingredients={ingredients} onChange={setIngredients} />
        </div>
      )}

      {recognized && ingredients.length > 0 && (
        <button
          onClick={goToStep2}
          className="w-full py-3.5 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
          aria-label={`인식된 재료 ${ingredients.length}개로 레시피 추천받기`}
        >
          레시피 추천받기 ({ingredients.length}가지 재료)
        </button>
      )}
    </div>
  );
}
