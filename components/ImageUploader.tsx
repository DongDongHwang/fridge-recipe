"use client";

import { useRef, useState } from "react";

interface Props {
  onImage: (base64: string, preview: string) => void;
}

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export default function ImageUploader({ onImage }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  function handleFile(file: File) {
    setError("");
    if (!ACCEPTED.includes(file.type)) {
      setError("JPG, PNG, WEBP 파일만 지원합니다.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setError("파일 크기는 10MB 이하여야 합니다.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      onImage(base64, base64);
    };
    reader.readAsDataURL(file);
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        aria-label="냉장고 사진 업로드. 클릭하거나 파일을 끌어다 놓으세요."
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`
          border-2 border-dashed rounded-xl py-8 px-6 text-center cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2
          ${dragging
            ? "border-blue-400 bg-blue-50"
            : "border-gray-300 bg-white hover:border-blue-300 hover:bg-gray-50"}
        `}
      >
        <div className="text-4xl mb-3" aria-hidden="true">📷</div>
        <p className="text-gray-700 font-semibold">사진을 드래그하거나 클릭하세요</p>
        <p className="text-sm text-gray-400 mt-1">JPG · PNG · WEBP · 최대 10MB</p>
        <p className="text-xs text-blue-500 mt-3 font-medium">냉장고 안쪽을 찍으면 더 정확하게 인식됩니다</p>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={onInputChange}
          aria-hidden="true"
        />
      </div>
      {error && (
        <div role="alert" className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <span aria-hidden="true">!</span>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
