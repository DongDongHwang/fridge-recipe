import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured =
  supabaseUrl.startsWith("https://") && supabaseAnonKey.length > 10;

// 키가 없을 때도 앱이 실행되도록 더미 URL 사용 (실제 요청은 AuthContext에서 막음)
export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : "https://placeholder.supabase.co",
  isSupabaseConfigured ? supabaseAnonKey : "placeholder-key"
);

export interface SavedRecipe {
  id: string;
  user_id: string;
  title: string;
  description: string;
  time_min: number;
  difficulty: string;
  servings: number;
  ingredients: string[];
  steps: string[];
  tip: string | null;
  tags: string[];
  memo: string;
  saved_at: string;
}
