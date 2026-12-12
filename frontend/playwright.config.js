import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:5187', channel: process.env.BROWSER_CHANNEL || undefined },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5187 --strictPort',
    url: 'http://127.0.0.1:5187',
    env: {
      VITE_SUPABASE_URL: 'https://synthetic.invalid',
      VITE_SUPABASE_ANON_KEY: 'fixture',
      VITE_API_URL: 'http://127.0.0.1:5187/test-api'
    }
  }
});
