import { getSupabaseClient } from '../lib/supabase';
import { mockAuth } from './mockApi';
import { shouldUseMockService, shouldUseSupabaseService } from './dataMode';

const shouldUseMockAuth = (): boolean => shouldUseMockService('auth');
const shouldUseSupabaseAuth = (): boolean => shouldUseSupabaseService('auth');

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface LoginData {
  username?: string;  // Optional for backward compatibility
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string | number;  // UUID for Supabase, number for mock
    username: string;
    email: string;
  };
}

export const register = async (data: RegisterData): Promise<AuthResponse> => {
  if (shouldUseMockAuth()) {
    return mockAuth.register(data);
  }
  if (!shouldUseSupabaseAuth()) {
    throw new Error('API auth mode is not implemented on frontend. Use Supabase or mock for auth.');
  }
  const supabase = getSupabaseClient();

  // Supabase registration
  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        username: data.username
      }
    }
  });

  if (error) throw error;
  if (!authData.user) throw new Error('Registration failed');

  // Get profile (created by trigger)
  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single();
  const profile = profileData as { username?: string } | null;

  return {
    token: authData.session?.access_token || '',
    user: {
      id: authData.user.id,
      username: profile?.username || data.username,
      email: authData.user.email || data.email
    }
  };
};

export const login = async (data: LoginData): Promise<AuthResponse> => {
  if (shouldUseMockAuth()) {
    // For mock, use username if provided, otherwise email
    return mockAuth.login({
      username: data.username || data.email,
      password: data.password
    });
  }
  if (!shouldUseSupabaseAuth()) {
    throw new Error('API auth mode is not implemented on frontend. Use Supabase or mock for auth.');
  }
  const supabase = getSupabaseClient();

  // Supabase login (uses email)
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password
  });

  if (error) throw error;
  if (!authData.user || !authData.session) throw new Error('Login failed');

  // Get profile
  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single();
  const profile = profileData as { username?: string } | null;

  return {
    token: authData.session.access_token,
    user: {
      id: authData.user.id,
      username: profile?.username || data.email.split('@')[0],
      email: authData.user.email || data.email
    }
  };
};

export const loginAsGuest = async (): Promise<AuthResponse> => {
  // Frontend-only guest mode (no Supabase needed)
  // This is a temporary feature that will be removed in production
  const guestId = `guest-${Date.now()}`;
  const guestUser = {
    id: guestId,
    username: 'Guest',
    email: 'guest@example.com'
  };
  const guestToken = `guest-token-${guestId}`;

  // Store in localStorage (client-side only)
  localStorage.setItem('token', guestToken);
  localStorage.setItem('user', JSON.stringify(guestUser));
  localStorage.setItem('isGuest', 'true');

  return {
    token: guestToken,
    user: guestUser
  };
};

export const isGuest = (): boolean => {
  if (shouldUseMockAuth()) {
    return localStorage.getItem('isGuest') === 'true';
  }

  // Check if current user is anonymous
  const userStr = localStorage.getItem('user');
  if (!userStr) return false;
  try {
    const user = JSON.parse(userStr);
    return user.email === 'guest@example.com';
  } catch {
    return false;
  }
};

export const logout = async (): Promise<void> => {
  if (shouldUseSupabaseAuth()) {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
  }
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('isGuest');
};

