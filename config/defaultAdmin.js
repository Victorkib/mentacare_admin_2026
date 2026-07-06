/**
 * Bootstrap admin profile for `npm run seed`.
 * Password must come from env — never hardcode credentials in source.
 */
export function getDefaultAdminConfig() {
  const password = process.env.DEFAULT_ADMIN_PASSWORD;
  if (!password || password.trim() === '') {
    throw new Error(
      'DEFAULT_ADMIN_PASSWORD is required. Set a strong password in .env before running npm run seed.'
    );
  }

  return {
    name: process.env.DEFAULT_ADMIN_NAME || 'Super Admin',
    email: process.env.DEFAULT_ADMIN_EMAIL || 'admin@mentacare.co.ke',
    password,
    role: 'super_admin',
    permissions: ['all'],
  };
}
