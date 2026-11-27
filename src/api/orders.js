import { http } from './http';

export async function listOrders(storeId, status) {
  const params = status ? { status } : {};
  const { data } = await http.get(`/stores/${storeId}/orders`, { params });
  return data;
}

export async function createOrder(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/orders`, payload);
  return data;
}

export async function getOrder(storeId, orderId) {
  const { data } = await http.get(`/stores/${storeId}/orders/${orderId}`);
  return data;
}

export async function updateOrderStatus(storeId, orderId, payload) {
  const body = typeof payload === 'string' ? { status: payload } : payload;
  const { data } = await http.patch(`/stores/${storeId}/orders/${orderId}/status`, body);
  return data;
}
