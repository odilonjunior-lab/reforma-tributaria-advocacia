import { ErroMotor } from "./catalogo"
import { calcularOperacao, type EntradaOperacao } from "./calcular"

/**
 * Adaptador fino para uma função serverless. Não abre conexão, não lê
 * segredo e não chama a AdvocaciaOS. O arquivo `api/calcular.ts` só
 * encaminha o POST para cá.
 */
export function calcularHttp(corpo: unknown): { status: number; body: unknown } {
  if (!corpo || typeof corpo !== "object") {
    return { status: 422, body: { codigo: "ENTRADA", erro: "Envie a operação em JSON." } }
  }
  try {
    return { status: 200, body: calcularOperacao(corpo as EntradaOperacao) }
  } catch (erro) {
    if (erro instanceof ErroMotor) {
      return { status: 422, body: { codigo: erro.codigo, erro: erro.message } }
    }
    throw erro
  }
}
