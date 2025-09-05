// Service API pour l'authentification et les appels backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

class ApiService {
  private baseUrl: string;
  private token: string | null;

  constructor() {
    this.baseUrl = API_BASE_URL;
    this.token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const config: RequestInit = {
      ...options,
      headers: this.getHeaders(),
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Erreur inconnue' }));
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentification avec votre API backend
  async login(credentials: { email: string; password: string }) {
    const response = await this.request<{ access_token: string; user: any; token_type: string; expires_in: number }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    this.setToken(response.access_token);
    return response;
  }

  async register(userData: {
    username: string;
    email: string;
    password: string;
    confirm_password: string;
    first_name?: string;
    last_name?: string;
  }) {
    const response = await this.request<{ access_token: string; user: any; token_type: string; expires_in: number }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    this.setToken(response.access_token);
    return response;
  }

  async getCurrentUser() {
    return await this.request<any>('/api/auth/me');
  }

  async refreshToken() {
    // Si votre backend a un endpoint de refresh, utilisez-le
    // Sinon, utilisez getCurrentUser pour valider le token existant
    return await this.getCurrentUser();
  }

  async updateProfile(profileData: { username?: string; first_name?: string; last_name?: string }) {
    return await this.request<any>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // Profil utilisateur
  async getUserProfile() {
    return await this.request<any>('/api/user/profile');
  }

  // Routes admin (si nécessaires)
  async getAllUsers(limit = 100, offset = 0) {
    return await this.request<any>(`/api/admin/users?limit=${limit}&offset=${offset}`);
  }

  async updateUserRole(userId: string, newRole: string) {
    return await this.request<any>(`/api/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ new_role: newRole }),
    });
  }

  // Gestion des tokens
  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  getToken(): string | null {
    return this.token;
  }

  removeToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  // Logout
  logout() {
    this.removeToken();
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  }

  // Test de connexion
  async testConnection() {
    try {
      await this.request('/api/health');
      return true;
    } catch {
      return false;
    }
  }
}

// Instance globale
export const apiService = new ApiService();

// Fonctions utilitaires
export const handleApiError = (error: any): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Une erreur inattendue s\'est produite';
};