import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let rememberSession = true;

const authStorage = {
  getItem(key) {
    return globalThis.localStorage.getItem(key) ?? globalThis.sessionStorage.getItem(key);
  },
  setItem(key, value) {
    const persistentStorage = rememberSession ? globalThis.localStorage : globalThis.sessionStorage;
    const temporaryStorage = rememberSession ? globalThis.sessionStorage : globalThis.localStorage;
    temporaryStorage.removeItem(key);
    persistentStorage.setItem(key, value);
  },
  removeItem(key) {
    globalThis.localStorage.removeItem(key);
    globalThis.sessionStorage.removeItem(key);
  },
};

export const setRememberSession = (remember) => {
  rememberSession = remember;
};

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  : null;
