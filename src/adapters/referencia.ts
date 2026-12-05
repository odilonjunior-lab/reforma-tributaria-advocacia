/**
 * Forma documentada da API de agentes do AdvocaciaOS.
 * Serve só de referência para um adapter futuro.
 * Este protótipo não faz pedido HTTP a esse endereço e não contém token.
 */
export const REFERENCIA_ADVOCACIAOS = {
  baseUrl: "https://app.advocaciaos.com.br/api/agentes/v1",
  autenticacao: "Authorization: Bearer <token do ambiente, fora do repositório>",
  endpoints: [
    { metodo: "GET", caminho: "/estado", uso: "Contexto do escritório autenticado" },
    { metodo: "GET", caminho: "/prazos", uso: "Prazos processuais já cadastrados na gestão" },
    { metodo: "POST", caminho: "/propostas", uso: "Registrar uma proposta de honorários gerada pelo módulo" },
  ],
} as const;
