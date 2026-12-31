import { termos } from "../../lib/legal.js";
import Texto from "./texto";

export const metadata = { title: "Termos de uso" };
export const dynamic = "force-dynamic";
export default function Termos() { return <Texto titulo="Termos de uso" secoes={termos} outro={{ href: "/privacidade", nome: "Política de privacidade" }} />; }
