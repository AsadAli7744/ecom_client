import { http } from './http';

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
