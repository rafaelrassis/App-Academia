// Sugestões ao digitar o nome (TRE-24). Os da academia vêm antes destes.
import { chaveFoto } from "./foto.js";

const BASE = `Abdominal|Abdominal bicicleta|Abdominal infra|Abdominal remador|Afundo|Agachamento búlgaro|Agachamento com barra|Agachamento com salto|Agachamento frontal|Agachamento goblet|Agachamento livre|Arranco|Arremesso|Bíceps alternado com halter|Bíceps com barra|Bíceps martelo|Bike|Box jump|Burpee|Cadeira abdutora|Cadeira adutora|Cadeira extensora|Cadeira flexora|Clean|Corda naval|Corrida|Crucifixo com halter|Crucifixo na polia|Deadlift|Desenvolvimento com barra|Desenvolvimento com halter|Double under|Elevação frontal|Elevação lateral|Elevação pélvica|Escalador|Face pull|Farmer walk|Flexão de braço|Good morning|Hack machine|Kettlebell swing|Leg press|Levantamento terra|Mergulho no banco|Mesa flexora|Muscle up|Panturrilha em pé|Panturrilha sentado|Paralela|Passada|Polichinelo|Prancha|Prancha lateral|Pular corda|Pullover|Push press|Puxada frontal|Puxada na polia|Remada baixa|Remada curvada com barra|Remada unilateral com halter|Remo|Rosca direta|Rosca Scott|Snatch|Stiff|Subida no banco|Supino com barra|Supino com halter|Supino inclinado|Thruster|Tríceps francês|Tríceps na polia|Tríceps testa|Wall ball`.split("|");

export function sugestoes(daAcademia) {
  const tem = new Set(), l = [];
  for (const nome of [...daAcademia, ...BASE]) { const k = chaveFoto(nome); if (k && !tem.has(k)) { tem.add(k); l.push(nome); } }
  return l.slice(0, 400);
}
