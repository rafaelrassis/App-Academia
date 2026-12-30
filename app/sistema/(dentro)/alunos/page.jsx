import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { linkDoAluno, listarAlunos } from "../../../../lib/servidor/alunos.js";
import { listarTreinos } from "../../../../lib/servidor/treinos.js";
import Alunos from "./lista";

// Spec 19
export default async function PaginaAlunos() {
  const conta = await exigirConta(), banco = obterBanco();
  const [l, treinos] = await Promise.all([listarAlunos(banco, conta), listarTreinos(banco, conta)]);
  return (
    <Alunos
      gestao={conta.papel === "GESTAO"}
      academia={conta.academia.nome}
      alunos={l.map((a) => ({ id: a.id, nome: a.nome, telefone: a.telefone, nota: a.nota, treinos: a.treinos, link: linkDoAluno(a.publico), arquivado: !!a.arquivadoEm }))}
      treinos={treinos.map((t) => ({ id: t.id, nome: t.nome.trim() || "Sem nome", modalidade: t.modalidade }))}
    />
  );
}
