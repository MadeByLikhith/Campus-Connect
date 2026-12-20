import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Temporarily disable Supabase while the remote project is offline/paused.
// Change TEMP_DISABLE_SUPABASE to false (and restart `npm run dev`) to re-enable Supabase.
export const TEMP_DISABLE_SUPABASE = true;

export const isSupabaseConfigured =
  !TEMP_DISABLE_SUPABASE &&
  Boolean(
    supabaseUrl &&
      supabaseUrl.trim() !== '' &&
      supabaseUrl.startsWith('http') &&
      supabaseAnonKey &&
      supabaseAnonKey.trim() !== '' &&
      !supabaseAnonKey.includes('your-anon-key')
  );

// Centralized Supabase Client
export const supabase: SupabaseClient = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : (createClient('https://mock-campusconnect.supabase.co', 'mock-anon-key-offline-mode', {
      auth: { persistSession: false },
    }));

// Realtime Broadcast Channel for multi-tab synchronization
export const realtimeBus = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('campus-connect-realtime')
  : {
      postMessage: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      close: () => {},
    };

export function broadcastRealtimeEvent(topic: string, payload: any) {
  try {
    realtimeBus.postMessage({ topic, payload, timestamp: Date.now() });
  } catch (err) {
    console.debug('BroadcastChannel send error:', err);
  }
}
