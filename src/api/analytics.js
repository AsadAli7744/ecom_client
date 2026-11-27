import { http } from './http';

export async function getDashboardAnalytics(storeId) {
  const { data } = await http.get(`/stores/${storeId}/analytics/dashboard`);
  return data;
}
