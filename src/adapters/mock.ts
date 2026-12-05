import { ESCRITORIO_DEMO, PRAZOS_DEMO } from "../data/ficticio";
import type { AdvocaciaOSAdapter, NovaProposta, PropostaHonorarios } from "./tipos";

export interface OpcoesMock {
  propostas?: PropostaHonorarios[];
  onChange?: (propostas: PropostaHonorarios[]) => void;
}

const PROPOSTA_INICIAL: PropostaHonorarios = {
  id: "prop-ficticia-001",
  clienteNome: "Oficina Norte Ltda.",
  clienteTipo: "PJ no lucro presumido",
  regime: "Lucro presumido",
  modo: "Preço novo — preservar o líquido",
  valorInformado: 8000,
  criadaEm: "2026-12-01T15:00:00.000Z",
  resumo: "Proposta fictícia da demonstração. ISS de 5% e redução do art. 127, no mesmo motor da calculadora.",
  anos: [
    { ano: 2026, clientePaga: 8757.53, liquido: 8000, porFora: 0 },
    { ano: 2027, clientePaga: 9092.44, liquido: 8000, porFora: 671.39 },
  ],
};

export function createMockAdvocaciaOS(opcoes: OpcoesMock = {}): AdvocaciaOSAdapter {
  const propostas = [...(opcoes.propostas ?? [PROPOSTA_INICIAL])];
  return {
    modo: "mock",
    async getEstado() {
      return {
        nome: ESCRITORIO_DEMO.nome,
        responsavel: ESCRITORIO_DEMO.responsavel,
        oab: ESCRITORIO_DEMO.oab,
        cidade: ESCRITORIO_DEMO.cidade,
        email: ESCRITORIO_DEMO.email,
        aviso: ESCRITORIO_DEMO.aviso,
      };
    },
    async getPrazos() {
      return PRAZOS_DEMO.map((prazo) => ({ ...prazo, origem: "mock" as const }));
    },
    async listarPropostas() {
      return [...propostas];
    },
    async criarProposta(input: NovaProposta) {
      const proposta: PropostaHonorarios = {
        ...input,
        id: `prop-demo-${propostas.length + 1}`,
        criadaEm: new Date().toISOString(),
      };
      propostas.unshift(proposta);
      opcoes.onChange?.([...propostas]);
      return proposta;
    },
  };
}
