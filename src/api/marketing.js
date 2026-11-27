import { http } from './http';

// =================== COUPONS & DISCOUNTS ===================

export async function listCoupons(storeId) {
  const { data } = await http.get(`/stores/${storeId}/marketing/coupons`);
  return data;
}

export async function createCoupon(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/marketing/coupons`, payload);
  return data;
}

export async function updateCoupon(storeId, couponId, payload) {
  const { data } = await http.patch(`/stores/${storeId}/marketing/coupons/${couponId}`, payload);
  return data;
}

export async function deleteCoupon(storeId, couponId) {
  const { data } = await http.delete(`/stores/${storeId}/marketing/coupons/${couponId}`);
  return data;
}

// =================== BANNERS & CAMPAIGNS ===================

export async function listBanners(storeId) {
  const { data } = await http.get(`/stores/${storeId}/marketing/banners`);
  return data;
}

export async function createBanner(storeId, payload) {
  const { data } = await http.post(`/stores/${storeId}/marketing/banners`, payload);
  return data;
}

export async function updateBanner(storeId, bannerId, payload) {
  const { data } = await http.patch(`/stores/${storeId}/marketing/banners/${bannerId}`, payload);
  return data;
}

export async function deleteBanner(storeId, bannerId) {
  const { data } = await http.delete(`/stores/${storeId}/marketing/banners/${bannerId}`);
  return data;
}
