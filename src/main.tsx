import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
// Bundled local Arabic & Latin fonts — zero external Google Fonts requests
import '@fontsource/tajawal/arabic-400.css';
import '@fontsource/tajawal/arabic-500.css';
import '@fontsource/tajawal/arabic-700.css';
import '@fontsource/tajawal/arabic-800.css';
import '@fontsource/tajawal/latin-400.css';
import '@fontsource/tajawal/latin-700.css';
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/amiri/arabic-700.css';
import '@fontsource/amiri/latin-400.css';
import App from './App.tsx';
import './index.css';

// Register PWA service worker for offline support and installability
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);

