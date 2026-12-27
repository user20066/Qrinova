import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './lib/LanguageContext';
import './index.css';

declare global {
  interface Window {
    __QRINOVA_MOUNTED__?: boolean;
  }
}

window.__QRINOVA_MOUNTED__ = true;

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
