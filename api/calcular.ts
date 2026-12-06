import { calcularHttp } from "../src/motor/http"

/**
 * Função opcional no formato da Vercel (`api/calcular.ts`).
 * Este repositório não faz deploy. Para experimentar localmente, importe
 * `calcularHttp` nos testes ou rode o protótipo com `npm run dev`.
 */
interface Pedido {
  method?: string
  body?: unknown
}

interface Resposta {
  status(codigo: number): { json(dados: unknown): void }
}

export default function handler(req: Pedido, res: Resposta): void {
  if (req.method && req.method !== "POST") {
    res.status(405).json({ erro: "Use POST com a operação em JSON." })
    return
  }
  const resultado = calcularHttp(req.body)
  res.status(resultado.status).json(resultado.body)
}
