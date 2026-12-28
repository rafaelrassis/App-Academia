import e from "./sistema.module.css";

export const metadata = { title: "Treino na TV", robots: { index: false }, referrer: "no-referrer" };

export default function Layout({ children }) {
  return <div className={e.sis}>{children}</div>;
}
