import {LanguageContext, type Language, translations} from './useLanguage';
import React, { useState } from 'react';



export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    return (sessionStorage.getItem('lang') as Language) || 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    sessionStorage.setItem('lang', lang);
  };

  const t = (key: string) => {
    // Attempt translation using exact key, lowercased, or return fallback
    const keyLower = key.toLowerCase();
    const mapKey = keyLower === 'master data' ? 'masterData' : keyLower;
    return translations[language][mapKey] || translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
