import { buscarClassificacao } from "./catalogo"
import { calcularOperacao } from "./calcular"
import { Dec } from "./decimal"

/**
 * Ponte do calculador de honorários para o motor. As alíquotas já vêm
 * decididas pela transição do escritório (inclusive a redução do art. 127,
 * quando a tela a liga). Aqui elas são publicadas com o arredondamento da
 * calculadora da Receita: quatro casas na alíquota e duas no valor.
 */
export interface PedidoDestaque {
  ano: number
  base: number
  /** Frações, não pontos percentuais. */
  aliquotaCbs: number
  aliquotaIbsUf: number
  aliquotaIbsMun: number
  cst?: string
  cClassTrib?: string
}

export interface DocumentoFiscal {
  cst: string
  cClassTrib: string
  artigo: string
  descricao: string
  vBC: string
  vCBS: string
  vIBSUF: string
  vIBSMun: string
  vIBS: string
}

export function destacarDocumento(pedido: PedidoDestaque): DocumentoFiscal {
  const cst = pedido.cst ?? "000"
  const cClassTrib = pedido.cClassTrib ?? "000001"
  const dia = `${pedido.ano}-06-15`
  const classificacao = buscarClassificacao(cClassTrib, cst, "cbs", dia)
  const saida = calcularOperacao({
    dhFatoGerador: `${dia}T12:00:00-03:00`,
    municipio: 3550308,
    uf: "SP",
    itens: [
      {
        numero: 1,
        cst,
        cClassTrib,
        baseCalculo: pedido.base,
        quantidade: 1,
        unidade: "SV",
        aliquotasNominais: {
          cbs: pontos(pedido.aliquotaCbs),
          ibsEstadual: pontos(pedido.aliquotaIbsUf),
          ibsMunicipal: pontos(pedido.aliquotaIbsMun),
        },
      },
    ],
  })
  const grupo = grupoDoPrimeiro(saida.objetos[0])
  return {
    cst,
    cClassTrib,
    artigo: classificacao.artigo ?? "LC 214/2025",
    descricao: classificacao.descricao,
    vBC: String(grupo.vBC),
    vCBS: String(grupoCbs(grupo).vCBS),
    vIBSUF: String(grupoUf(grupo).vIBSUF),
    vIBSMun: String(grupoMun(grupo).vIBSMun),
    vIBS: String(grupo.vIBS),
  }
}

function pontos(fracao: number): string {
  return Dec.fromNumber(fracao).mul(Dec.parse("100")).formatarCasas(8)
}

function grupoDoPrimeiro(objeto: unknown): Record<string, unknown> {
  const ibs = (objeto as { tribCalc: { IBSCBS: { gIBSCBS?: Record<string, unknown> } } }).tribCalc.IBSCBS
  if (!ibs.gIBSCBS) throw new Error("O destaque não gerou grupo de IBS/CBS.")
  return ibs.gIBSCBS
}

function grupoCbs(grupo: Record<string, unknown>): Record<string, unknown> {
  return grupo.gCBS as Record<string, unknown>
}

function grupoUf(grupo: Record<string, unknown>): Record<string, unknown> {
  return grupo.gIBSUF as Record<string, unknown>
}

function grupoMun(grupo: Record<string, unknown>): Record<string, unknown> {
  return grupo.gIBSMun as Record<string, unknown>
}
