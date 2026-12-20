export function dashboardPathForRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'it_employee') return '/it/dashboard';
  return '/workspace';
}
