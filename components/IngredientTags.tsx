"use client";

import { useState, KeyboardEvent } from "react";

export interface Ingredient {
  name: string;
  quantity: string | null;
  confidence: number;
}

interface Props {
  ingredients: Ingredient[];
  onChange: (ingredients: Ingredient[]) => void;
}

export default function IngredientTags({ ingredients, onChange }: Props) {
  const [input, setInput] = useState("");

  function remove(index: number) {
    onChange(ingredients.filter((_, i) => i !== index));
  }

  function add() {
    const name = input.trim();
    if (!name) return;
    onChange([...ingredients, { name, quantity: null, confidence: 1.0 }]);
    setInput("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") add();
  }

  const uncertainCount = ingredients.filter((item) => item.confidence < 0.5).length;

  return (
    <div className="space-y-3">
      {uncertainCount > 0 && (
        <p className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          <span className="font-semibold text-gray-500">?</span> 표시는 AI가 불확실하게 인식한 재료입니다. 확인 후 삭제하거나 그대로 사용하세요.
        </p>
      )}
      <div className="flex flex-wrap gap-2" role="list" aria-label="인식된 재료 목록">
        {ingredients.map((item, i) => {
          const uncertain = item.confidence < 0.5;
          return (
            <span
              key={i}
              role="listitem"
              className={`
                inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium
                ${uncertain
                  ? "bg-gray-100 text-gray-500 border border-gray-300"
                  : "bg-blue-100 text-blue-800 border border-blue-200"}
              `}
            >
              {uncertain && <span className="text-xs font-bold text-gray-400" aria-label="불확실">?</span>}
              <span>{item.name}</span>
              {item.quantity && (
                <span className="text-xs opacity-60">({item.quantity})</span>
              )}
              <button
                onClick={() => remove(i)}
                className="ml-1 w-4 h-4 flex items-center justify-center hover:text-red-500 transition-colors leading-none rounded-full hover:bg-red-50"
                aria-label={`${item.name} 삭제`}
              >
                ×
              </button>
            </span>
          );
        })}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="재료명 입력 후 Enter 또는 추가 버튼"
          aria-label="재료 직접 추가"
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
        />
        <button
          onClick={add}
          aria-label="재료 추가"
          className="min-w-[72px] px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-sm font-medium transition-colors"
        >
          + 추가
        </button>
      </div>
    </div>
  );
}
