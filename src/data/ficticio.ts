import type { RegimeEscritorio, TipoCliente } from "../domain/types";

/** Dados inventados para a demonstração. Nenhum cliente, CPF, processo ou contrato é real. */
export interface ClienteDemo {
  id: string;
  nome: string;
  tipo: TipoCliente;
  documento: string;
  area: string;
  cidade: string;
  honorarioReferencia: number;
  nota: string;
}

export interface ProcessoDemo {
  id: string;
  numero: string;
  clienteId: string;
  area: string;
  fase: string;
  orgao: string;
}

export interface PrazoDemo {
  id: string;
  processoNumero: string;
  cliente: string;
  descricao: string;
  data: string;
}

export const ESCRITORIO_DEMO = {
  nome: "Almeida & Costa Advogados",
  responsavel: "Helena Prado",
  oab: "OAB/SP 000.000 (fictícia)",
  cidade: "São Paulo/SP",
  email: "helena.prado@exemplo.invalid",
  regime: "lucro_presumido" as RegimeEscritorio,
  aviso: "Demonstração com dados fictícios. A API de produção do AdvocaciaOS não é chamada.",
};

export const CLIENTES_DEMO: ClienteDemo[] = [
  {
    id: "cli-maria",
    nome: "Maria Luzia Ferreira",
    tipo: "pf",
    documento: "CPF fictício 000.000.000-00",
    area: "Família e sucessões",
    cidade: "Cidade Exemplo/SP",
    honorarioReferencia: 2500,
    nota: "Acompanhamento mensal inventado. Pessoa física, sem crédito de IBS/CBS.",
  },
  {
    id: "cli-paulo",
    nome: "Paulo Mendes",
    tipo: "pf",
    documento: "CPF fictício 000.000.000-01",
    area: "Criminal",
    cidade: "Cidade Exemplo/SP",
    honorarioReferencia: 8000,
    nota: "Honorários de êxito fictícios, além de um valor inicial.",
  },
  {
    id: "cli-oficina",
    nome: "Oficina Norte Ltda.",
    tipo: "pj_lucro_presumido",
    documento: "CNPJ fictício 00.000.000/0001-00",
    area: "Empresarial",
    cidade: "Cidade Exemplo/SP",
    honorarioReferencia: 8000,
    nota: "Contrato mensal fictício com pessoa jurídica no lucro presumido.",
  },
  {
    id: "cli-cereais",
    nome: "Cereais do Vale S.A.",
    tipo: "pj_lucro_real",
    documento: "CNPJ fictício 00.000.000/0001-91",
    area: "Empresarial",
    cidade: "Cidade Exemplo/MG",
    honorarioReferencia: 30000,
    nota: "Contrato corporativo fictício. Cliente no regime regular, com crédito em tese.",
  },
  {
    id: "cli-padaria",
    nome: "Padaria Sol Nascente",
    tipo: "pj_simples_puro",
    documento: "CNPJ fictício 00.000.000/0001-10",
    area: "Cível",
    cidade: "Cidade Exemplo/SP",
    honorarioReferencia: 1800,
    nota: "Cliente fictício no Simples puro. Crédito limitado, não estimado aqui.",
  },
  {
    id: "cli-instituto",
    nome: "Instituto Horizonte",
    tipo: "administracao_publica",
    documento: "CNPJ fictício 00.000.000/0001-20",
    area: "Administrativo",
    cidade: "Cidade Exemplo/SP",
    honorarioReferencia: 12000,
    nota: "Contrato administrativo fictício, só para mostrar a trilha dos arts. 373 a 377.",
  },
];

export const PROCESSOS_DEMO: ProcessoDemo[] = [
  {
    id: "proc-1",
    numero: "0000001-00.2026.8.26.0100 (fictício)",
    clienteId: "cli-maria",
    area: "Família",
    fase: "Conciliação",
    orgao: "Vara de Família da demonstração",
  },
  {
    id: "proc-2",
    numero: "0000002-00.2025.8.26.0100 (fictício)",
    clienteId: "cli-paulo",
    area: "Criminal",
    fase: "Instrução",
    orgao: "Vara Criminal da demonstração",
  },
  {
    id: "proc-3",
    numero: "0000003-00.2024.8.26.0100 (fictício)",
    clienteId: "cli-oficina",
    area: "Empresarial",
    fase: "Recurso",
    orgao: "Câmara Cível da demonstração",
  },
  {
    id: "proc-4",
    numero: "0000004-00.2026.8.26.0100 (fictício)",
    clienteId: "cli-cereais",
    area: "Contratual",
    fase: "Conhecimento",
    orgao: "Vara Empresarial da demonstração",
  },
  {
    id: "proc-5",
    numero: "0000005-00.2026.8.26.0100 (fictício)",
    clienteId: "cli-padaria",
    area: "Cível",
    fase: "Inicial",
    orgao: "Juizado da demonstração",
  },
];

export const PRAZOS_DEMO: PrazoDemo[] = [
  {
    id: "prz-1",
    processoNumero: "0000001-00.2026.8.26.0100 (fictício)",
    cliente: "Maria Luzia Ferreira",
    descricao: "Contestação fictícia",
    data: "2026-12-12",
  },
  {
    id: "prz-2",
    processoNumero: "0000002-00.2025.8.26.0100 (fictício)",
    cliente: "Paulo Mendes",
    descricao: "Memoriais fictícios",
    data: "2026-12-18",
  },
  {
    id: "prz-3",
    processoNumero: "0000003-00.2024.8.26.0100 (fictício)",
    cliente: "Oficina Norte Ltda.",
    descricao: "Contrarrazões fictícias",
    data: "2027-01-08",
  },
];

export function clientePorId(id: string): ClienteDemo | undefined {
  return CLIENTES_DEMO.find((cliente) => cliente.id === id);
}
