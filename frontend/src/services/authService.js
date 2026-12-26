import { apiRequest } from './apiClient';

/**
 * Auth service — prepared for Phase 2 backend contracts:
 * POST /api/auth/signup
 * POST /api/auth/login
 */
export async function loginUser(credentials) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export async function signupUser(payload) {
  return apiRequest('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
