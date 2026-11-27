import { http } from './http';

export async function listStaffUsers() {
  const { data } = await http.get('/users/staff');
  return data;
}
