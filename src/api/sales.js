import { http } from './http';

export async function listSales(storeId) {
  const { data } = await http.get(`/stores/${storeId}/sales`);
  return data;
}

export async function getSale(storeId, saleId) {
  const { data } = await http.get(`/stores/${storeId}/sales/${saleId}`);
  return data;
}

export async function createSale(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/sales`, payload);
  return data;
}
