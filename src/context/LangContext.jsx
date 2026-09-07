import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const LangContext = createContext({ lang: "es", setLang: () => {} });

export function LangProvider({ children, defaultLang = "es" }) {
  const [lang, setLangState] = useState(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("lang") : null;
    return saved || defaultLang || "es";
  });

  const setLang = (l) => {
    const v = (l || "").toLowerCase();
    if (!v || (v !== "es" && v !== "en")) return;
    setLangState(v);
    try {
      localStorage.setItem("lang", v);
      // Actualiza el <html lang="…">
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("lang", v);
      }
    } catch {}
  };

  useEffect(() => {
    // Asegura atributo lang en primer render
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("lang", lang);
    }
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang }), [lang]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}