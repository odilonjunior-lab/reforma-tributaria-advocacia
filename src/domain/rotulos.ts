import type { ModoPreco, RegimeEscritorio, TipoCliente } from "./types";

export const ROTULO_REGIME: Record<RegimeEscritorio, string> = {
  pf_autonoma: "Pessoa física autônoma",
  simples_puro: "Simples Nacional puro",
  simples_hibrido: "Simples híbrido (IBS/CBS fora do DAS)",
  lucro_presumido: "Lucro presumido",
  lucro_real: "Lucro real",
};

export const ROTULO_CLIENTE: Record<TipoCliente, string> = {
  pf: "Pessoa física",
  pj_lucro_real: "PJ no lucro real",
  pj_lucro_presumido: "PJ no lucro presumido",
  pj_simples_puro: "PJ no Simples puro",
  pj_simples_hibrido: "PJ no Simples híbrido",
  administracao_publica: "Administração pública",
};

export const ROTULO_MODO: Record<ModoPreco, string> = {
  preservar_liquido: "Preço novo — preservar o líquido",
  contrato_fechado: "Contrato fechado — preço que não aumenta",
};

export const ROTULO_STATUS: Record<string, string> = {
  vigente: "Vigente",
  provisorio: "Provisória",
  estimativa: "Estimativa",
  projecao: "Projeção",
  em_discussao: "Em discussão",
  parametro_local: "Dado local",
  interpretacao: "Interpretação",
};

export const AREAS_ATUACAO = [
  { id: "civel", rotulo: "Cível" },
  { id: "familia", rotulo: "Família e sucessões" },
  { id: "criminal", rotulo: "Criminal" },
  { id: "trabalhista", rotulo: "Trabalhista" },
  { id: "previdenciario", rotulo: "Previdenciário" },
  { id: "empresarial", rotulo: "Empresarial" },
  { id: "tributario", rotulo: "Tributário" },
  { id: "administrativo", rotulo: "Administrativo" },
  { id: "outra", rotulo: "Outra área" },
] as const;
