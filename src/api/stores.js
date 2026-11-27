import { http } from './http';

export async function listStores() {
  const { data } = await http.get('/stores');
  return data;
}

export async function getStore(storeId) {
  const { data } = await http.get(`/stores/${storeId}`);
  return data;
}

export async function updateStore(storeId, payload) {
  const { data } = await http.patch(`/stores/${storeId}`, payload);
  return data;
}

export async function listStoreMembers(storeId) {
  const { data } = await http.get(`/stores/${storeId}/members`);
  return data;
}

export async function addStoreMember(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/members`, payload);
  return data;
}

export async function removeStoreMember(storeId, memberId) {
  const { data } = await http.delete(`/stores/${storeId}/members/${memberId}`);
  return data;
}
