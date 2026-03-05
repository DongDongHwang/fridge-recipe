import { NextRequest, NextResponse } from "next/server";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

const PROMPT = `이 냉장고/식품 이미지에서 보이는 모든 식재료를 인식해주세요.
결과는 반드시 아래 JSON 형식으로만 응답해주세요. 다른 텍스트는 포함하지 마세요.
{
  "ingredients": [
    { "name": "재료명(한국어)", "quantity": "대략적인 양 또는 null", "confidence": 0.0~1.0 }
  ]
}`;

async function callOpenRouter(imageBase64: string): Promise<Response> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY not configured");

  return fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemma-3-12b-it:free",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: imageBase64 },
            },
            {
              type: "text",
              text: PROMPT,
            },
          ],
        },
      ],
    }),
  });
}

function parseIngredients(text: string) {
  // JSON 블록 추출 시도
  const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) ||
    text.match(/```\s*([\s\S]*?)```/) ||
    text.match(/(\{[\s\S]*\})/);

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      if (parsed.ingredients) return parsed.ingredients;
    } catch {
      // fallthrough
    }
  }

  // 직접 JSON 파싱 시도
  try {
    const parsed = JSON.parse(text);
    if (parsed.ingredients) return parsed.ingredients;
  } catch {
    // fallthrough
  }

  // Fallback: 줄 단위로 텍스트 추출
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  return lines
    .filter((l) => !l.startsWith("{") && !l.startsWith("}") && !l.startsWith("[") && !l.startsWith("]"))
    .map((l) => ({
      name: l.replace(/^[-*•·]\s*/, "").replace(/\(.*\)/, "").trim(),
      quantity: null,
      confidence: 0.5,
    }))
    .filter((item) => item.name.length > 0)
    .slice(0, 20);
}

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();
    if (!image || typeof image !== "string") {
      return NextResponse.json({ error: "이미지가 필요합니다." }, { status: 400 });
    }
    if (image.length > 14_000_000) {
      return NextResponse.json({ error: "이미지가 너무 큽니다. 10MB 이하로 업로드해주세요." }, { status: 413 });
    }

    let res = await callOpenRouter(image);

    // 429 Rate Limit: Retry-After 헤더 기준 대기 후 최대 3회 재시도
    let retries = 0;
    while (res.status === 429 && retries < 3) {
      const retryAfter = Number(res.headers.get("Retry-After") ?? 0);
      const waitMs = retryAfter > 0 ? retryAfter * 1000 : (retries + 1) * 10000;
      console.log(`429 rate limit — ${waitMs / 1000}초 후 재시도 (${retries + 1}/3)`);
      await new Promise((r) => setTimeout(r, waitMs));
      res = await callOpenRouter(image);
      retries++;
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error("OpenRouter error:", res.status, errText);
      if (res.status === 429) {
        return NextResponse.json(
          { error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요. (무료 모델 한도 초과)" },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: `API 오류: ${res.status}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "";

    if (!content) {
      return NextResponse.json({ ingredients: [] });
    }

    const ingredients = parseIngredients(content);

    if (ingredients.length === 0) {
      return NextResponse.json(
        { error: "식재료를 찾을 수 없습니다. 다른 사진을 올려주세요." },
        { status: 200 }
      );
    }

    return NextResponse.json({ ingredients });
  } catch (err) {
    console.error("recognize route error:", err);
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 });
  }
}
