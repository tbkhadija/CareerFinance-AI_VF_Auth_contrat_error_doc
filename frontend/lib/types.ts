// Types pour l'authentification et l'application

export interface User {
  id: string;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role: 'user' | 'premium' | 'admin';
  is_active: boolean;
  total_analyses: number;
  document_analyses_count: number;
  salary_analyses_count: number;
  coaching_sessions_count: number;
  created_at: string;
  last_login?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
  first_name?: string;
  last_name?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface ApiError {
  detail: string;
  status_code?: number;
}

// Types pour les analyses
export interface AnalysisResult {
  id: string;
  type: 'document' | 'salary' | 'coaching';
  result: any;
  created_at: string;
  user_id: string;
}

// Types pour les composants
export interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'user' | 'premium' | 'admin';
  fallbackUrl?: string;
}

export interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}
