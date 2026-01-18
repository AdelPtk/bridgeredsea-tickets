import { createContext, useContext, useState, ReactNode } from "react";

type Lang = "he" | "en";

interface LangContextValue {
  lang: Lang;
  isEnglish: boolean;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangContextValue | undefined>(undefined);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("he");

  return (
    <LangContext.Provider value={{ lang, isEnglish: lang === "en", setLang }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const context = useContext(LangContext);
  if (!context) {
    throw new Error("useLang must be used within LangProvider");
  }
  return context;
}
