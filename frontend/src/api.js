import { createClient } from '@supabase/supabase-js';
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
export async function api(path, options = {}, token) {
  if (import.meta.env.VITE_API_URL === 'offline') {
    throw new Error('The development API is offline while hosting is being configured.');
  }
  const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:8000') + path, {
    ...options, headers: {'Content-Type':'application/json', ...(token ? {Authorization:`Bearer ${token}`} : {})}
  });
  if (!response.ok) { const error = await response.json().catch(() => ({})); throw Object.assign(new Error(typeof error.detail === 'string' ? error.detail : `Request failed (${response.status})`), {status: response.status}); }
  return response.json();
}
