import { http } from './http';

export async function createOrder(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/orders`, payload);
  return data;
}

export async function getOrder(storeId, orderId) {
  const { data } = await http.get(`/stores/${storeId}/orders/${orderId}`);
  return data;
}

export async function updateOrderStatus(storeId, orderId, status) {
  const { data } = await http.patch(`/stores/${storeId}/orders/${orderId}/status`, { status });
  return data;
}
