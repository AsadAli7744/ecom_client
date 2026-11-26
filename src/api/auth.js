import { http } from './http';

export async function login(email, password) {
  const { data } = await http.post('/auth/login', { email, password });
  if (data.accessToken) {
    localStorage.setItem('accessToken', data.accessToken);
  }
  if (data.refreshToken) {
    localStorage.setItem('refreshToken', data.refreshToken);
  }
  return data;
}

export async function register(payload) {
  const { data } = await http.post('/auth/register', payload);
  if (data.accessToken) {
    localStorage.setItem('accessToken', data.accessToken);
  }
  if (data.refreshToken) {
    localStorage.setItem('refreshToken', data.refreshToken);
  }
  return data;
}

export async function fetchMe() {
  const { data } = await http.get('/users/me');
  return data.user;
}

export function clearSession() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}
