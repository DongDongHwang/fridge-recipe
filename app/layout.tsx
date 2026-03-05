import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AnalysisProvider } from "@/context/AnalysisContext";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "냉장고 레시피",
  description: "냉장고 사진으로 레시피를 추천받으세요",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <AuthProvider>
          <AnalysisProvider>
            <Nav />
            <main className="max-w-2xl mx-auto px-4 py-8">{children}</main>
          </AnalysisProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
