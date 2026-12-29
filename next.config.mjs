/** @type {import('next').NextConfig} */
const nextConfig = {
  // CON-22: endereço curto para digitar no controle da TV. Permanente para o aparelho guardar e abrir sem internet.
  redirects: async () => [
    { source: "/", destination: "/sistema", permanent: false },
    { source: "/tv1", destination: "/sistema/tv", permanent: true },
    { source: "/tv2", destination: "/sistema/tv?n=2", permanent: true },
  ],
};
export default nextConfig;
