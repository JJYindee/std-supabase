import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://lijdjeywspcwdxqllaqy.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_3m2lIXxU-F8YSQqwEjBa1Q_nfYbPTzu';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Student {
  sid: number;
  sname: string;
  phone: string;
  Image?: string | null;
  created_at: string;
}
