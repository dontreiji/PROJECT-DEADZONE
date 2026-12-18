import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';
export const cloudConfigured = Boolean(url && anonKey);
const client: SupabaseClient | null = cloudConfigured ? createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null;

function requireClient(): SupabaseClient {
  if (!client) throw new Error('Login online ainda não configurado. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.');
  return client;
}

export async function getCloudSession(): Promise<Session | null> {
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onCloudAuthChange(callback: (session: Session | null) => void): () => void {
  if (!client) return () => undefined;
  const { data } = client.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function createAccount(email: string, password: string, nickname: string): Promise<void> {
  const { error } = await requireClient().auth.signUp({
    email: email.trim(),
    password,
    options: { data: { nickname: nickname.trim().slice(0, 20) } }
  });
  if (error) throw error;
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await requireClient().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await requireClient().auth.signOut();
  if (error) throw error;
}

export async function loadCloudProgress(): Promise<Record<string, string> | null> {
  const db = requireClient();
  const { data: { user }, error: userError } = await db.auth.getUser();
  if (userError) throw userError;
  if (!user) return null;
  const { data, error } = await db.from('player_saves').select('save_data').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  const save = data?.save_data;
  if (!save || typeof save !== 'object' || Array.isArray(save)) return null;
  return Object.fromEntries(Object.entries(save).filter(([key, value]) => key.startsWith('deadzone') && typeof value === 'string')) as Record<string, string>;
}

export async function saveCloudProgress(saveData: Record<string, string>): Promise<void> {
  const db = requireClient();
  const { data: { user }, error: userError } = await db.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Sessão expirada. Entre novamente.');
  const rawNickname = String(user.user_metadata?.nickname ?? '').trim();
  const nickname = (rawNickname || user.email?.split('@')[0] || 'PLAYER').slice(0, 20);
  const { error } = await db.from('player_saves').upsert({
    user_id: user.id, nickname, save_data: saveData, updated_at: new Date().toISOString()
  }, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function submitCloudScore(score: number, stage: number, kills: number, runId: string): Promise<void> {
  const { error } = await requireClient().rpc('submit_run_score', {
    p_run_id: runId, p_score: Math.floor(score), p_stage: Math.floor(stage), p_kills: Math.floor(kills)
  });
  if (error) throw error;
}

export async function loadCloudLeaderboard(): Promise<Array<{ nickname: string; score: number; stage: number; kills: number; created_at: string }>> {
  const { data, error } = await requireClient().from('leaderboard_entries')
    .select('nickname,score,stage,kills,created_at')
    .order('score', { ascending: false }).order('created_at', { ascending: true }).limit(20);
  if (error) throw error;
  return (data ?? []) as Array<{ nickname: string; score: number; stage: number; kills: number; created_at: string }>;
}
