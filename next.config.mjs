/** @type {import('next').NextConfig} */
const nextConfig = {
  // These use Node APIs / WebAssembly files; load them from node_modules at runtime.
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  poweredByHeader: false,
};

export default nextConfig;
