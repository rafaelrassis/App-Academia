"use client";

import { useEffect, useState } from "react";
import e from "../../../sistema.module.css";

const CHAVE = "tv-preparo";
// Os nomes mudam com o ano da TV: o texto diz o que procurar, não só o caminho.
const APAGAR = {
  samsung: ["Samsung", ["Em Configurações, abra Geral e Privacidade, Energia e Economia de Energia.", "Desligue Desligamento Automático e Economia Automática de Energia.", "Se houver Protetor de Tela, desligue também."]],
  lg: ["LG", ["Em Configurações, abra Geral, Sistema, Hora e Temporizador, Temporizadores.", "Desligue Desligar automaticamente após 4 horas."], "Nas LG mais novas, o protetor de tela não desliga e pode cobrir o treino. Faça o teste do passo 6. Se a tela apagar, use um TV box ou Chromecast nela."],
  google: ["Android ou Google TV", ["Em Configurações, abra Sistema, Energia.", "Em Quando inativo, escolha Nunca.", "Se o descanso de tela aparecer, abra Protetor de tela e aumente o tempo."]],
  outra: ["Outra marca", ["Nas configurações, procure Energia, Economia ou Temporizador.", "Desligue tudo o que apaga a TV sozinha e o protetor de tela.", "Se a TV não deixar, use um TV box ou Chromecast nela."]],
};

export default function Passos({ endereco, gestao, nomes }) {
  const [marca, setMarca] = useState("samsung");
  const [feitos, setFeitos] = useState({});
  useEffect(() => { try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (APAGAR[g?.marca]) setMarca(g.marca); setFeitos(g?.feitos ?? {}); } catch { /* sem memória, começa do zero */ } }, []);
  const guardar = (m, f) => { setMarca(m); setFeitos(f); try { localStorage.setItem(CHAVE, JSON.stringify({ marca: m, feitos: f })); } catch { /* segue só na tela */ } };
  const [, linhas, cuidado] = APAGAR[marca];
  const passos = [
    ["rede", "Tomada e internet", ["Ligue a TV direto na tomada, sem interruptor que alguém apague.", "Entre no Wi-Fi e salve a senha. Cabo de rede é melhor, se houver."]],
    ["apagar", "A TV não pode apagar sozinha", linhas, cuidado],
    ["volume", "Som", ["Tire a TV do mudo e deixe o volume acima da música.", "Se usa caixa de som, ligue antes do teste."]],
    ["abrir", "Abrir o treino", [`No navegador da TV, abra ${endereco}/tv1. Na segunda TV, ${endereco}/tv2.`, "Salve nos favoritos e use a tela cheia do navegador."]],
    ["conectar", "Conectar e testar", [gestao ? "No celular, abra TVs, toque em Conectar TV e digite o código." : "Peça para a gestão digitar o código em TVs, Conectar TV.", "Na TV, toque em Ativar e testar o som."]],
    ["teste", "Teste de 30 minutos", ["Deixe a TV com um treino, sem tocar em nada, por 30 minutos.", "Se ela apagar ou mudar de tela, volte ao passo 2."]],
  ];
  const n = passos.filter(([id]) => feitos[id]).length;
  return (
    <div className={`${e.pilha} ${e.estreita}`}>
      <fieldset className={e.quando}>
        <legend>Qual é a TV?</legend>
        {Object.entries(APAGAR).map(([id, [nome]]) => <label key={id} className={e.op}><input type="radio" name="marca" checked={marca === id} onChange={() => guardar(id, feitos)} />{nome}</label>)}
      </fieldset>
      <p className={e.mut}>Se usa um TV box ou Chromecast, escolha Android ou Google TV.</p>
      <p role="status"><b>{n === passos.length ? "TV pronta." : `${n} de ${passos.length} passos feitos`}</b></p>
      {passos.map(([id, titulo, itens, aviso], i) => (
        <section key={id} className={`${e.cx} ${e.pilha}`} style={{ gap: 10 }}>
          <h2>{i + 1}. {titulo}</h2>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>{itens.map((x) => <li key={x}>{x}</li>)}</ul>
          {aviso && <p className={e.alerta}>{aviso}</p>}
          <label className={e.op}><input type="checkbox" checked={!!feitos[id]} onChange={(ev) => guardar(marca, { ...feitos, [id]: ev.target.checked })} />Feito</label>
        </section>
      ))}
      <button type="button" className={e.btn} onClick={() => guardar(marca, {})}>{nomes.length ? "Recomeçar para outra TV" : "Desmarcar tudo"}</button>
      <p className={`${e.mut} ${e.peq}`}>Os nomes dos menus mudam com o modelo e o ano da TV.</p>
    </div>
  );
}
