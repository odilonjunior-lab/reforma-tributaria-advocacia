export interface EstadoEscritorio {
  nome: string;
  responsavel: string;
  oab: string;
  cidade: string;
  email: string;
  aviso: string;
}

export interface PrazoProcessual {
  id: string;
  processoNumero: string;
  cliente: string;
  descricao: string;
  data: string;
  origem: "mock";
}

export interface AnoProposta {
  ano: number;
  clientePaga: number;
  liquido: number;
  porFora: number;
}

export interface PropostaHonorarios {
  id: string;
  clienteNome: string;
  clienteTipo: string;
  regime: string;
  modo: string;
  valorInformado: number;
  criadaEm: string;
  resumo: string;
  anos: AnoProposta[];
}

export interface NovaProposta {
  clienteNome: string;
  clienteTipo: string;
  regime: string;
  modo: string;
  valorInformado: number;
  resumo: string;
  anos: AnoProposta[];
}

/**
 * Contrato do módulo com a gestão do escritório.
 * A referência de produção está em `referencia.ts` e não é chamada.
 */
export interface AdvocaciaOSAdapter {
  readonly modo: "mock";
  getEstado(): Promise<EstadoEscritorio>;
  getPrazos(): Promise<PrazoProcessual[]>;
  listarPropostas(): Promise<PropostaHonorarios[]>;
  criarProposta(input: NovaProposta): Promise<PropostaHonorarios>;
}
