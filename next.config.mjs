/** @type {import('next').NextConfig} */
const nextConfig = {
  // CON-22: endereço curto para digitar no controle da TV. Permanente para o aparelho guardar e abrir sem internet.
  redirects: async () => [
    { source: "/", destination: "/sistema", permanent: false },
    { source: "/tv1", destination: "/sistema/tv", permanent: true },
    { source: "/tv:n([2-9])", destination: "/sistema/tv?n=:n", permanent: true },
  ],
};
export default nextConfig;
