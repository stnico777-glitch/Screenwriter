import { createClient } from '@supabase/supabase-js';

let client: any = null;

const getSupabaseConfig = () => {
  const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || '';
  return { supabaseUrl, supabaseAnonKey };
};

export const getSupabaseClient = (): any => {
  if (client) {
    return client;
  }

  const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Missing Supabase environment variables. Required: REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY'
    );
  }

  client = createClient(supabaseUrl, supabaseAnonKey);
  return client;
};

export const hasSupabaseConfig = (): boolean => {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig();
  return Boolean(supabaseUrl && supabaseAnonKey);
};

