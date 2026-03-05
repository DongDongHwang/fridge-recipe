import { NextRequest } from "next/server";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

const SYSTEM_PROMPT = `당신은 전문 요리사입니다. 주어진 재료로 만들 수 있는 레시피를 정확히 3개 추천해주세요.
반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 포함하지 마세요.
{
  "recipes": [
    {
      "title": "요리 이름",
      "description": "한 줄 설명",
      "time": "조리 시간(분, 숫자만)",
      "difficulty": "쉬움|보통|어려움",
      "servings": 2,
      "ingredients": ["재료1 양", "재료2 양"],
      "steps": ["1. ...", "2. ..."],
      "tip": "요리 팁 (없으면 null)"
    }
  ]
}`;

interface Ingredient {
  name: string;
  quantity: string | null;
}

interface Filters {
  time?: string;
  difficulty?: string;
  servings?: string;
}

async function callOpenRouter(userMessage: string): Promise<Response> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY not configured");

  // Gemma 모델은 system role을 지원하지 않으므로 user 메시지에 통합
  const fullMessage = `${SYSTEM_PROMPT}\n\n${userMessage}`;

  return fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemma-3-12b-it:free",
      stream: true,
      messages: [
        { role: "user", content: fullMessage },
      ],
    }),
  });
}

export async function POST(req: NextRequest) {
  try {
    const { ingredients, filters }: { ingredients: Ingredient[]; filters: Filters } =
      await req.json();

    const ingredientList = ingredients
      .map((i) => (i.quantity ? `${i.name} ${i.quantity}` : i.name))
      .join(", ");

    const filterLines = [
      filters?.time ? `조리시간: ${filters.time}` : "",
      filters?.difficulty ? `난이도: ${filters.difficulty}` : "",
      filters?.servings ? `인원: ${filters.servings}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const userMessage = `재료: ${ingredientList}${filterLines ? "\n" + filterLines : ""}`;

    let res = await callOpenRouter(userMessage);

    // 429 Rate Limit: Retry-After 헤더 기준 대기 후 최대 3회 재시도
    let retries = 0;
    while (res.status === 429 && retries < 3) {
      const retryAfter = Number(res.headers.get("Retry-After") ?? 0);
      const waitMs = retryAfter > 0 ? retryAfter * 1000 : (retries + 1) * 10000;
      console.log(`429 rate limit — ${waitMs / 1000}초 후 재시도 (${retries + 1}/3)`);
      await new Promise((r) => setTimeout(r, waitMs));
      res = await callOpenRouter(userMessage);
      retries++;
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error("OpenRouter error:", res.status, errText);
      if (res.status === 429) {
        return new Response(
          JSON.stringify({ error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요. (무료 모델 한도 초과)" }),
          { status: 429, headers: { "Content-Type": "application/json" } }
        );
      }
      let detail = "";
      try {
        const errJson = JSON.parse(errText);
        detail = errJson?.error?.message ?? errJson?.message ?? "";
      } catch { /* ignore */ }
      return new Response(
        JSON.stringify({ error: `API 오류 ${res.status}${detail ? ": " + detail : ""}` }),
        { status: res.status, headers: { "Content-Type": "application/json" } }
      );
    }

    // SSE 스트림을 그대로 클라이언트로 전달
    return new Response(res.body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    console.error("recipes route error:", err);
    return new Response(JSON.stringify({ error: "서버 오류가 발생했습니다." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
