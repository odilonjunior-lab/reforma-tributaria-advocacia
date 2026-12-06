import type { DocumentoFiscal } from "../motor/destaque";

export const ANOS_TRANSICAO = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033] as const;
export type AnoTransicao = (typeof ANOS_TRANSICAO)[number];

export type StatusParametro =
  | "vigente"
  | "provisorio"
  | "estimativa"
  | "projecao"
  | "em_discussao"
  | "parametro_local"
  | "interpretacao";

export type RegimeEscritorio =
  | "pf_autonoma"
  | "simples_puro"
  | "simples_hibrido"
  | "lucro_presumido"
  | "lucro_real";

export type TipoCliente =
  | "pf"
  | "pj_lucro_real"
  | "pj_lucro_presumido"
  | "pj_simples_puro"
  | "pj_simples_hibrido"
  | "administracao_publica";

export type ModoPreco = "preservar_liquido" | "contrato_fechado";
export type IssModo = "percentual" | "fixo_uniprofissional";
export type CbsModo = "teste" | "referencia_menos_art347" | "referencia";
export type IbsModo = "teste_2026" | "teste_2027" | "fracao_plena";

export interface Citacao {
  id: string;
  rotulo: string;
  norma: string;
  url?: string;
  nota: string;
}

export interface ParametroNumero {
  id: string;
  rotulo: string;
  valor: number;
  unidade: "fracao" | "pontos" | "reais";
  status: StatusParametro;
  citacaoId: string;
  nota: string;
}

export interface FatorAnual {
  ano: AnoTransicao;
  iss: number;
  ibsFracao: number | null;
  cbsModo: CbsModo;
  ibsModo: IbsModo;
  citacaoIds: string[];
  nota: string;
}

export interface EventoTransicao {
  id: string;
  inicio: string;
  fim?: string;
  titulo: string;
  descricao: string;
  gravidade: "alta" | "media" | "info";
  status: StatusParametro;
  citacaoIds: string[];
  perfis: string[];
}

export interface FlagsModelo {
  aplicarReducaoNoAnoTeste: boolean;
  aplicarReducaoNoIbsTeste2027: boolean;
  recolhimentoTeste2026Dispensado: boolean;
}

export interface Parametros {
  versao: string;
  consultadoEm: string;
  citacoes: Citacao[];
  aliquotas: {
    cbsReferencia2027: ParametroNumero;
    ivaDualEstimado: ParametroNumero;
    ibsPlenaEstimada: ParametroNumero;
    reducaoArt127: ParametroNumero;
    cbsTeste2026: ParametroNumero;
    ibsTeste2026: ParametroNumero;
    ibsTeste2027: ParametroNumero;
    ajusteArt347: ParametroNumero;
    pisCofinsPresumido: ParametroNumero;
    pisCofinsReal: ParametroNumero;
  };
  flags: FlagsModelo;
  transicao: FatorAnual[];
  eventos: EventoTransicao[];
}

export interface EntradaCalculadora {
  modo: ModoPreco;
  valor: number;
  regime: RegimeEscritorio;
  cliente: TipoCliente;
  reducaoArt127: boolean;
  issModo: IssModo;
  issAliquota: number;
  issFixoMensal: number;
  creditosInsumos: number;
  obrigacoesAcessorias2026: boolean;
}

export interface EfeitoCliente {
  fator: number | null;
  credito: number;
  custo: number | null;
  nota: string;
}

export interface ReferenciaRegular {
  cbs: number;
  ibs: number;
  porFora: number;
  clientePaga: number;
}

export interface LinhaAno {
  ano: AnoTransicao;
  cbsAliquotaCheia: number;
  ibsAliquotaCheia: number;
  cbsAliquotaEfetiva: number;
  ibsAliquotaEfetiva: number;
  cbsAliquotaCobrada: number;
  ibsAliquotaCobrada: number;
  issAliquotaEfetiva: number;
  issFixo: number;
  pisCofinsAliquota: number;
  base: number;
  valorIss: number;
  valorPisCofins: number;
  valorCbsDestacado: number;
  valorIbsDestacado: number;
  valorCbs: number;
  valorIbs: number;
  porFora: number;
  clientePaga: number;
  liquidoEscritorio: number;
  remessa: number;
  efeitoCliente: EfeitoCliente;
  documentoFiscal: DocumentoFiscal & { nota: string };
  referenciaRegular: ReferenciaRegular | null;
  cbsProvisoria: boolean;
  ibsEstimada: boolean;
  tags: string[];
  observacoes: string[];
  citacaoIds: string[];
}

export interface ResultadoCalculo {
  ok: true;
  versaoParametros: string;
  consultadoEm: string;
  anos: LinhaAno[];
  premissas: string[];
  citacaoIds: string[];
}

export interface ErroCalculo {
  ok: false;
  erro: string;
}

export type SaidaCalculo = ResultadoCalculo | ErroCalculo;
