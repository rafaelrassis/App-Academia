import { chaveBusca } from "./treino.js";

// Spec 13. A imagem é do nome do exercício, sem acento, caixa ou pontuação.
export const LIMITE_FOTO = { foto: 300_000, gif: 1_000_000, quantas: 200, lado: 1000 };
export const chaveFoto = (nome) => chaveBusca(String(nome ?? "")).replace(/[^a-z0-9]+/g, " ").trim();
export const TRECHO = { segundos: 4, porSegundo: 6 }; // IMG-09
export const LIMITE_PERFIL = { bytes: 60_000, lado: 320, cref: 20 }; // ACE-28
