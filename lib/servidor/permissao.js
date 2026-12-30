// ACE-27: monta treinos, mas não mexe nas TVs. Gestão nunca fica limitada.
export const soEdita = (ator) => ator.papel !== "GESTAO" && ator.soEdita === true;
export const NAO_ENVIA = "Sua conta só edita treinos. Para enviar para a TV ou dar aula, fale com a gestão.";
// Embrulha a ação de quem mexe na TV.
export const quemEnvia = (fazer) => async (banco, ator, ...resto) => (soEdita(ator) ? { erro: NAO_ENVIA } : fazer(banco, ator, ...resto));
