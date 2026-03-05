"use client";

export interface Recipe {
  title: string;
  description: string;
  time: string;
  difficulty: "쉬움" | "보통" | "어려움";
  servings: number;
  ingredients: string[];
  steps: string[];
  tip?: string | null;
}

interface Props {
  recipe: Recipe;
  onSave: (recipe: Recipe) => void;
}

export const difficultyColor: Record<string, string> = {
  쉬움: "bg-green-100 text-green-700",
  보통: "bg-yellow-100 text-yellow-700",
  어려움: "bg-red-100 text-red-700",
};

export default function RecipeCard({ recipe, onSave }: Props) {
  return (
    <article className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-sm">
      {/* 헤더 */}
      <div>
        <h3 className="text-lg font-bold text-gray-800">{recipe.title}</h3>
        <p className="text-sm text-gray-500 mt-1">{recipe.description}</p>
      </div>

      {/* 뱃지 */}
      <div className="flex flex-wrap gap-2 text-xs font-medium" aria-label="레시피 정보">
        <span className="flex items-center gap-1 bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
          조리 {recipe.time}분
        </span>
        <span
          className={`px-2.5 py-1 rounded-full ${difficultyColor[recipe.difficulty] ?? "bg-gray-100 text-gray-600"}`}
          aria-label={`난이도 ${recipe.difficulty}`}
        >
          {recipe.difficulty}
        </span>
        <span className="flex items-center gap-1 bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
          {recipe.servings}인분
        </span>
      </div>

      {/* 재료 */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-1.5">재료</h4>
        <ul className="flex flex-wrap gap-1" aria-label="필요한 재료">
          {recipe.ingredients.map((item, i) => (
            <li
              key={i}
              className="text-xs bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded-full"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* 조리 순서 */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-2">조리 순서</h4>
        <ol className="space-y-2" aria-label="조리 순서">
          {recipe.steps.map((step, i) => (
            <li key={i} className="text-sm text-gray-600 flex gap-2.5">
              <span
                className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-xs flex items-center justify-center font-bold"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <span>{step.replace(/^\d+\.\s*/, "")}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* 팁 */}
      {recipe.tip && (
        <div className="bg-yellow-50 border border-yellow-100 rounded-xl px-3 py-2.5 text-sm text-yellow-800" role="note" aria-label="요리 팁">
          <span className="font-semibold">팁:</span> {recipe.tip}
        </div>
      )}

      {/* 저장 버튼 */}
      <button
        onClick={() => onSave(recipe)}
        className="w-full py-3 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white font-semibold rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
        aria-label={`${recipe.title} 레시피를 레시피북에 저장`}
      >
        이 레시피 저장하기
      </button>
    </article>
  );
}
