import tabelasJson from "./dados/tabelas.json"
import { Dec } from "./decimal"

export interface ReducaoTabela {
  tributo: number
  valor: string
  inicio: string
  fim: string | null
}

export interface ClassificacaoTabela {
  id: number
  codigo: string
  descricao: string
  tipoAliquota: string
  cst: string
  cstDescricao: string
  familia: "cbs" | "is"
  grupoIbsCbs: boolean
  grupoReducao: boolean
  grupoDiferimento: boolean
  tratamentoId: number
  inicio: string
  fim: string | null
  artigo: string | null
  referenciaNormativa: string | null
  reducoes: ReducaoTabela[]
}

export interface TratamentoTabela {
  id: number
  descricao: string
  expressaoAliquota: string | null
  expressaoAliquotaEfetiva: string | null
  expressaoBaseCalculo: string
  expressaoTributoCalculado: string
  expressaoTributoDevido: string | null
  expressaoPercentualDiferimento: string | null
  expressaoValorDiferimento: string | null
  possuiPercentualReducao: boolean
  exigeGrupoDesoneracao: boolean
  incompativelComSuspensao: boolean
  possuiAjuste: boolean
  possuiMonofasia: boolean
  inicio: string
  fim: string | null
}

export interface VigenciaValor {
  tributo?: string
  valor: string
  inicio: string
  fim: string | null
}

export interface TabelasMotor {
  fonte: {
    titulo: string
    repositorio: string
    commit: string
    versao: string
    licenca: string
    titular: string
    nota: string
  }
  tributos: { is: number; cbs: number; ibsUf: number; ibsMun: number }
  tratamentos: TratamentoTabela[]
  classificacoes: ClassificacaoTabela[]
  aliquotasReferencia: VigenciaValor[]
  transferenciaCbs: VigenciaValor[]
  redutorCompraGovernamental: VigenciaValor[]
}

export const TABELAS = tabelasJson as TabelasMotor

const TRATAMENTOS = new Map(TABELAS.tratamentos.map((item) => [item.id, item]))

export function tratamentoPorId(id: number): TratamentoTabela {
  const tratamento = TRATAMENTOS.get(id)
  if (!tratamento) throw new Error(`Tratamento ${id} não está na tabela.`)
  return tratamento
}

export function vigente(inicio: string, fim: string | null, dia: string): boolean {
  return inicio <= dia && (fim == null || fim >= dia)
}

export function buscarClassificacao(
  codigo: string,
  cst: string,
  familia: "cbs" | "is",
  dia: string,
): ClassificacaoTabela {
  const achadas = TABELAS.classificacoes.filter(
    (item) =>
      item.codigo === codigo &&
      item.cst === cst &&
      item.familia === familia &&
      vigente(item.inicio, item.fim, dia),
  )
  if (achadas.length !== 1) {
    throw new ErroMotor(
      "CLASSIFICACAO_NAO_ENCONTRADA",
      `Classificação ${codigo} com CST ${cst} (${familia}) não encontrada em ${dia}.`,
    )
  }
  return achadas[0]
}

export function percentualReducao(classificacao: ClassificacaoTabela, tributo: number, dia: string): Dec {
  const faixa = classificacao.reducoes.find(
    (item) => item.tributo === tributo && vigente(item.inicio, item.fim, dia),
  )
  return faixa ? Dec.parse(faixa.valor) : Dec.zero()
}

export function aliquotaReferencia(tributo: "cbs" | "ibsUf" | "ibsMun", dia: string): Dec | null {
  const faixa = TABELAS.aliquotasReferencia.find(
    (item) => item.tributo === tributo && vigente(item.inicio, item.fim, dia),
  )
  return faixa ? Dec.parse(faixa.valor) : null
}

export function transferenciaCbs(dia: string): Dec | null {
  const faixa = TABELAS.transferenciaCbs.find((item) => vigente(item.inicio, item.fim, dia))
  return faixa ? Dec.parse(faixa.valor) : null
}

export function redutorCompraGovernamental(dia: string): Dec | null {
  const faixa = TABELAS.redutorCompraGovernamental.find((item) => vigente(item.inicio, item.fim, dia))
  return faixa ? Dec.parse(faixa.valor) : null
}

/** Redução do art. 127 da LC 214/2025 para a classificação 200056, em fração (0,30). */
export function reducaoArt127(dia = "2026-01-01"): Dec {
  const classificacao = buscarClassificacao("200056", "200", "cbs", dia)
  return percentualReducao(classificacao, TABELAS.tributos.cbs, dia).div(Dec.parse("100"))
}

export class ErroMotor extends Error {
  constructor(
    readonly codigo: string,
    message: string,
  ) {
    super(message)
    this.name = "ErroMotor"
  }
}
