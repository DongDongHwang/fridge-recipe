"use client";

import { createContext, useContext, useState, useCallback } from "react";

interface AnalysisContextType {
  isAnalyzing: boolean;
  analysisLabel: string;
  setAnalyzing: (active: boolean, label?: string) => void;
}

const AnalysisContext = createContext<AnalysisContextType>({
  isAnalyzing: false,
  analysisLabel: "",
  setAnalyzing: () => {},
});

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisLabel, setAnalysisLabel] = useState("");

  const setAnalyzing = useCallback((active: boolean, label = "") => {
    setIsAnalyzing(active);
    setAnalysisLabel(label);
  }, []);

  return (
    <AnalysisContext.Provider value={{ isAnalyzing, analysisLabel, setAnalyzing }}>
      {children}
    </AnalysisContext.Provider>
  );
}

export const useAnalysis = () => useContext(AnalysisContext);
