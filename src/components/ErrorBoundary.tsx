import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { AnimatedMenuBackdrop } from './AnimatedMenuBackdrop';
import { readStoredLanguage } from '../lib/LanguageContext';
import { ADMIN_TRANSLATIONS } from '../data/adminTranslations';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const lang = readStoredLanguage();
    let readable = error.message || ADMIN_TRANSLATIONS[lang].errorBoundary.description;
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) readable = parsed.error;
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const lang = readStoredLanguage();
      const t = ADMIN_TRANSLATIONS[lang].errorBoundary;
      return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0A09] p-6 text-[#F3EFE8]">
          <AnimatedMenuBackdrop lang={lang} variant="dashboard" />
          <div className="modal-sheet-in relative z-10 w-full max-w-md rounded-2xl border border-[#C9A46B]/28 bg-[#141210]/88 p-7 text-center shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/14 text-rose-300">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-3xl font-semibold text-[#F8F5EF]">{t.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A8A095]">
              {this.state.message || t.description}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-5 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.reloadBtn}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
