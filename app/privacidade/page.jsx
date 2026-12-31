import { privacidade } from "../../lib/legal.js";
import Texto from "../termos/texto";

export const metadata = { title: "Política de privacidade" };
export const dynamic = "force-dynamic";
export default function Privacidade() { return <Texto titulo="Política de privacidade" secoes={privacidade} outro={{ href: "/termos", nome: "Termos de uso" }} />; }
