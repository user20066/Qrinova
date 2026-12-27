import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Language } from '../types/menu';

const STORAGE_KEY = 'qrinova_lang';
const LEGACY_STORAGE_KEY = 'menuhub_login_lang';

export const SITE_TITLES: Record<Language, string> = {
  az: 'Qrinova — Rəqəmsal QR Menyu Platforması',
  ru: 'Qrinova — Платформа цифровых QR-меню',
  en: 'Qrinova — Digital QR Menu Platform',
};

function isValidLanguage(value: unknown): value is Language {
  return value === 'az' || value === 'ru' || value === 'en';
}

export function readStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'az';
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang')?.toLowerCase();
    if (isValidLanguage(urlLang)) return urlLang;

    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isValidLanguage(saved)) return saved;

    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (isValidLanguage(legacy)) return legacy;
  } catch {
    // ignore storage access errors
  }
  return 'az';
}

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'az',
  setLang: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => readStoredLanguage());

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.localStorage.setItem(LEGACY_STORAGE_KEY, next);
    } catch {
      // ignore storage quota/privacy errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (
        (e.key === STORAGE_KEY || e.key === LEGACY_STORAGE_KEY) &&
        isValidLanguage(e.newValue)
      ) {
        setLangState(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
