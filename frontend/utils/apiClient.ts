// utils/apiClient.ts
import { getAuthToken } from '../utils/getAuthToken'
export async function apiCall(url: string, options: RequestInit = {}) {
  const token = await getAuthToken()
  
  if (!token) {
    throw new Error('Session expirée')
  }
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
    },
  })
  
  if (response.status === 401) {
    const errorData = await response.json().catch(() => ({}))
    
    if (errorData.detail === 'session_expired') {
      // Essayer de rafraîchir une fois
      const newToken = await getAuthToken()
      if (newToken && newToken !== token) {
        // Retry avec le nouveau token
        return fetch(url, {
          ...options,
          headers: {
            ...options.headers,
            'Authorization': `Bearer ${newToken}`,
          },
        })
      }
    }
    
    throw new Error('Session expirée')
  }
  
  return response
}