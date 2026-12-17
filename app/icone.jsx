export default function Icone({ size = 34, cor = "#0C0D10" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M6.5 7v10M17.5 7v10M3 9.5v5M21 9.5v5M6.5 12h11" />
    </svg>
  );
}
