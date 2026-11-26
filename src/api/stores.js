import { http } from './http';

export async function listStores() {
  const { data } = await http.get('/stores');
  return data;
}

export async function getStore(storeId) {
  const { data } = await http.get(`/stores/${storeId}`);
  return data;
}
