import { http } from './http';

export async function listStoreProducts(storeId) {
  const { data } = await http.get(`/stores/${storeId}/inventory/products`);
  return data;
}

export async function createProduct(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/inventory/products`, payload);
  return data;
}

export async function updateProduct(storeId, productId, payload) {
  const { data } = await http.patch(`/stores/${storeId}/inventory/products/${productId}`, payload);
  return data;
}

export async function deleteProduct(storeId, productId) {
  const { data } = await http.delete(`/stores/${storeId}/inventory/products/${productId}`);
  return data;
}

export async function listCategories(storeId) {
  const { data } = await http.get(`/stores/${storeId}/inventory/categories`);
  return data;
}

export async function createCategory(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/inventory/categories`, payload);
  return data;
}

export async function getLowStockAlerts(storeId, threshold) {
  const params = threshold !== undefined ? { threshold } : {};
  const { data } = await http.get(`/stores/${storeId}/inventory/low-stock-alerts`, { params });
  return data;
}

export async function listProductBatches(storeId, productId, status) {
  const params = status ? { status } : {};
  const { data } = await http.get(
    `/stores/${storeId}/inventory/products/${productId}/batches`,
    { params },
  );
  return data;
}

export async function listActiveBatches(storeId, productId) {
  const { data } = await http.get(
    `/stores/${storeId}/inventory/products/${productId}/batches/active`,
  );
  return data;
}

export async function getInventoryValuation(storeId, productId) {
  const { data } = await http.get(
    `/stores/${storeId}/inventory/products/${productId}/valuation`,
  );
  return data;
}
