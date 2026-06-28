import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const missingVars: string[] = [];
if (!import.meta.env.VITE_SUPABASE_URL) missingVars.push('VITE_SUPABASE_URL');
if (!import.meta.env.VITE_SUPABASE_ANON_KEY) missingVars.push('VITE_SUPABASE_ANON_KEY');

if (missingVars.length > 0) {
  document.body.innerHTML = `<div style="font-family:sans-serif;padding:2rem;color:#991b1b">
    <strong>Configuration error:</strong> Missing required environment variables: ${missingVars.join(', ')}.
    Check your .env file or hosting platform settings.
  </div>`;
  throw new Error(`Missing environment variables: ${missingVars.join(', ')}`);
}

createRoot(document.getElementById('root')!).render(<App />);
