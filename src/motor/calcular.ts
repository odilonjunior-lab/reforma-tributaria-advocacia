import {
  Dec,
  ZERO,
  arredondarValorFiscal,
  fracaoParaPercentual,
  percentualParaFracao,
  publicarAliquota,
} from "./decimal"
import { avaliarExpressao, expressaoUsaAliquota } from "./expressao"
import {
  ErroMotor,
  TABELAS,
  aliquotaReferencia,
  buscarClassificacao,
  percentualReducao,
  redutorCompraGovernamental,
  transferenciaCbs,
  tratamentoPorId,
  type ClassificacaoTabela,
  type TratamentoTabela,
} from "./catalogo"

export interface AliquotasNominais {
  cbs?: number | string
  ibsEstadual?: number | string
  ibsMunicipal?: number | string
  impostoSeletivo?: { adValorem?: number; adRem?: number }
}

export interface GrupoImpostoSeletivo {
  cst: string
  cClassTrib: string
  baseCalculo: number
  quantidade?: number
  unidade?: string
  impostoInformado?: number | null
}

export interface ItemOperacao {
  numero: number
  cst: string
  cClassTrib: string
  baseCalculo?: number | null
  quantidade?: number
  unidade?: string
  ncm?: string | null
  nbs?: string | null
  aliquotasNominais?: AliquotasNominais
  impostoSeletivo?: GrupoImpostoSeletivo | null
  tributacaoRegular?: { cst: string; cClassTrib: string } | null
}

export interface EntradaOperacao {
  id?: string
  versao?: string
  dhFatoGerador?: string
  dataHoraEmissao?: string
  municipio?: number
  uf?: string
  itens: ItemOperacao[]
  gCompraGov?: { tpEnteGov: number; tpOperGov?: number; pRedutor?: number } | null
}

type Json = string | number | boolean | null | Json[] | { [chave: string]: Json }

export interface SaidaOperacao {
  oper?: { gCompraGov: { tpEnteGov: number; pRedutor: string; tpOperGov: number } }
  objetos: Json[]
  total: Json
}

interface TributoCalculado {
  aliq: Dec
  efet: Dec
  red: Dec
  base: Dec
  devido: Dec
  dif: { pontos: Dec; valor: Dec } | null
  gred: boolean
  gibs: boolean
}

/**
 * Calcula CBS, IBS e, quando o item traz alíquota, o Imposto Seletivo.
 * O formato de saída acompanha o JSON de `POST /regime-geral` da calculadora
 * da Receita (valores e alíquotas como texto do leiaute). A memória de cálculo
 * em texto livre não é reproduzida: a regressão oficial também a ignora.
 */
export function calcularOperacao(entrada: EntradaOperacao): SaidaOperacao {
  if (!entrada || !Array.isArray(entrada.itens) || entrada.itens.length === 0) {
    throw new ErroMotor("ENTRADA", "A operação precisa de ao menos um item.")
  }
  const dia = dataFatoGerador(entrada)
  const ano = Number(dia.slice(0, 4))
  const compra = resolverCompra(entrada.gCompraGov, dia, ano)
  const objetos = entrada.itens.map((item) => calcularItem(item, dia, compra))
  const saida: SaidaOperacao = { objetos, total: totalizar(objetos) }
  if (compra) {
    saida.oper = {
      gCompraGov: {
        tpEnteGov: compra.ente,
        pRedutor: compra.redutor.formatarAliquota(),
        tpOperGov: compra.operacao,
      },
    }
  }
  return saida
}

function dataFatoGerador(entrada: EntradaOperacao): string {
  const bruto = entrada.dhFatoGerador ?? entrada.dataHoraEmissao
  if (!bruto || bruto.length < 10) {
    throw new ErroMotor("DATA", "Informe dhFatoGerador no formato ISO.")
  }
  return bruto.slice(0, 10)
}

interface Compra {
  ente: number
  operacao: number
  equivalente: "uniao" | "estado" | "municipio"
  redutor: Dec
  transferencia: Dec
  redistribuir: boolean
}

function resolverCompra(
  grupo: EntradaOperacao["gCompraGov"],
  dia: string,
  ano: number,
): Compra | null {
  if (!grupo) return null
  const equivalente = equivalenteEnte(grupo.tpEnteGov)
  const redutor = redutorCompraGovernamental(dia)
  if (!redutor) throw new ErroMotor("REDUTOR", `Redutor de compra governamental não encontrado em ${dia}.`)
  const transferencia = transferenciaCbs(dia)
  if (ano >= 2027 && !transferencia) {
    throw new ErroMotor("TRANSFERENCIA", `Percentual de transferência da CBS não encontrado em ${dia}.`)
  }
  return {
    ente: grupo.tpEnteGov,
    operacao: grupo.tpOperGov ?? 1,
    equivalente,
    redutor,
    transferencia: transferencia ?? ZERO,
    redistribuir: ano >= 2027,
  }
}

function equivalenteEnte(codigo: number): Compra["equivalente"] {
  if (codigo === 1) return "uniao"
  if (codigo === 2 || codigo === 3) return "estado"
  if (codigo === 4 || codigo === 5 || codigo === 6) return "municipio"
  throw new ErroMotor("ENTE", `Tipo de ente governamental ${codigo} não é aceito.`)
}

function calcularItem(item: ItemOperacao, dia: string, compra: Compra | null): Json {
  const seletivo = calcularSeletivo(item, dia)
  const informado = seletivo ? (item.impostoSeletivo?.impostoInformado ?? 0) : 0
  const baseInformada = resolverBaseInformada(item)
  let classificacao = buscarClassificacao(item.cClassTrib, item.cst, "cbs", dia)
  let regular: { cst: string; cClassTrib: string } | null = null
  if (classificacao && tratamentoPorId(classificacao.tratamentoId).exigeGrupoDesoneracao) {
    if (!item.tributacaoRegular) {
      throw new ErroMotor(
        "TRIBUTACAO_REGULAR",
        `A classificação ${item.cClassTrib} exige o grupo de tributação regular.`,
      )
    }
    regular = item.tributacaoRegular
    classificacao = buscarClassificacao(regular.cClassTrib, regular.cst, "cbs", dia)
    if (tratamentoPorId(classificacao.tratamentoId).incompativelComSuspensao) {
      throw new ErroMotor(
        "SUSPENSAO",
        `A classificação ${regular.cClassTrib} é incompatível com suspensão.`,
      )
    }
  }
  const tratamento = tratamentoPorId(classificacao.tratamentoId)
  if (tratamento.possuiAjuste || tratamento.possuiMonofasia) {
    throw new ErroMotor(
      "NAO_IMPLEMENTADO",
      `O tratamento "${tratamento.descricao}" (${item.cClassTrib}) não entra neste motor. A calculadora da Receita também recusa ajuste e monofasia neste ponto.`,
    )
  }

  const tribCalc: Record<string, Json> = {}
  if (seletivo) tribCalc.IS = seletivo.saida
  const ibs: Record<string, Json> = { CST: item.cst, cClassTrib: item.cClassTrib }

  if (classificacao.grupoIbsCbs || regular) {
    const quantidade = Dec.from(item.quantidade ?? 0)
    const isCalc = seletivo ? seletivo.valor : ZERO
    const isInf = Dec.from(informado)
    const pRedutor = compra ? compra.redutor : ZERO
    const cbs = calcularTributo(classificacao, tratamento, 2, nominal(item, "cbs", dia), baseInformada, quantidade, isInf, isCalc, pRedutor, dia)
    const uf = calcularTributo(classificacao, tratamento, 3, nominal(item, "ibsUf", dia), baseInformada, quantidade, isInf, isCalc, pRedutor, dia)
    const mun = calcularTributo(classificacao, tratamento, 4, nominal(item, "ibsMun", dia), baseInformada, quantidade, isInf, isCalc, pRedutor, dia)
    ibs.gIBSCBS = montarGrupo(cbs, uf, mun, regular, compra)
  }
  tribCalc.IBSCBS = ibs
  return { nObj: item.numero, tribCalc }
}

function nominal(item: ItemOperacao, tributo: "cbs" | "ibsUf" | "ibsMun", dia: string): Dec {
  const mapa = item.aliquotasNominais
  const chave = tributo === "ibsUf" ? "ibsEstadual" : tributo === "ibsMun" ? "ibsMunicipal" : "cbs"
  const informado = mapa?.[chave]
  if (typeof informado === "number") return Dec.fromNumber(informado)
  if (typeof informado === "string" && informado.trim() !== "") return Dec.parse(informado)
  const referencia = aliquotaReferencia(tributo, dia)
  if (!referencia) {
    throw new ErroMotor(
      "ALIQUOTA",
      `Não há alíquota de referência de ${tributo} em ${dia}. A partir de 2027 a Receita exige aliquotasNominais.`,
    )
  }
  return referencia
}

function resolverBaseInformada(item: ItemOperacao): Dec {
  const grupo = item.impostoSeletivo
  if (!grupo) {
    if (item.baseCalculo == null) throw new ErroMotor("BASE", `Item ${item.numero} sem base de cálculo.`)
    return Dec.from(item.baseCalculo)
  }
  const baseIs = Dec.from(grupo.baseCalculo)
  const informado = Dec.from(grupo.impostoInformado ?? 0)
  if (item.baseCalculo == null) return baseIs.add(informado)
  const base = Dec.from(item.baseCalculo)
  if (grupo.impostoInformado != null && base.comparar(baseIs.add(informado)) !== 0) {
    throw new ErroMotor(
      "BASE_INCONSISTENTE",
      `Item ${item.numero}: a base do IBS/CBS deve ser a base do Imposto Seletivo mais o imposto informado.`,
    )
  }
  if (grupo.impostoInformado == null && base.menorQue(baseIs)) {
    throw new ErroMotor("BASE_MENOR", `Item ${item.numero}: a base é menor que a base do Imposto Seletivo.`)
  }
  return base
}

interface Seletivo {
  valor: Dec
  saida: Record<string, Json>
}

function calcularSeletivo(item: ItemOperacao, dia: string): Seletivo | null {
  const grupo = item.impostoSeletivo
  if (!grupo) return null
  const nominalIs = item.aliquotasNominais?.impostoSeletivo
  if (nominalIs?.adValorem == null && nominalIs?.adRem == null) return null
  const classificacao = buscarClassificacao(grupo.cClassTrib, grupo.cst, "is", dia)
  const tratamento = tratamentoPorId(classificacao.tratamentoId)
  const adValorem = nominalIs.adValorem == null ? null : Dec.fromNumber(nominalIs.adValorem).quantizar(4)
  const adRem = nominalIs.adRem == null ? null : Dec.fromNumber(nominalIs.adRem).quantizar(4)
  const baseInformada = Dec.from(grupo.baseCalculo)
  const quantidade = Dec.from(grupo.quantidade ?? 0)
  const ambiente: Record<string, Dec> = {
    baseCalculoInformada: baseInformada,
    quantidade,
    aliquotaAdValorem: adValorem ? percentualParaFracao(adValorem) : ZERO,
    aliquotaAdRem: adRem ?? ZERO,
  }
  const base = arredondarValorFiscal(avaliarExpressao(tratamento.expressaoBaseCalculo, ambiente))
  ambiente.baseCalculo = base
  const calculado = arredondarValorFiscal(avaliarExpressao(tratamento.expressaoTributoCalculado, ambiente))
  const devido = tratamento.expressaoTributoDevido
    ? arredondarValorFiscal(avaliarExpressao(tratamento.expressaoTributoDevido, { ...ambiente, tributoCalculado: calculado }))
    : calculado
  const saida: Record<string, Json> = {
    CSTIS: grupo.cst,
    cClassTribIS: grupo.cClassTrib,
    vBCIS: base.formatarMoeda(),
  }
  if (adValorem) saida.pIS = adValorem.formatarAliquota()
  if (adRem) {
    saida.pISEspec = adRem.formatarAliquota()
    saida.adRemIS = adRem.formatarAliquota()
  }
  if (grupo.unidade) saida.uTrib = grupo.unidade
  if (grupo.quantidade != null) saida.qTrib = formatarQuantidade(Dec.from(grupo.quantidade))
  saida.vIS = devido.formatarMoeda()
  return { valor: devido, saida }
}

function calcularTributo(
  classificacao: ClassificacaoTabela,
  tratamento: TratamentoTabela,
  tributo: 2 | 3 | 4,
  pontos: Dec,
  baseInformada: Dec,
  quantidade: Dec,
  isInformado: Dec,
  isCalculado: Dec,
  pRedutor: Dec,
  dia: string,
): TributoCalculado {
  const red = tratamento.possuiPercentualReducao ? percentualReducao(classificacao, tributo, dia) : ZERO
  const redFracao = percentualParaFracao(red)
  const valor = percentualParaFracao(pontos)
  let aliquota: Dec
  if (!expressaoUsaAliquota(tratamento.expressaoAliquota)) {
    aliquota = valor
  } else {
    aliquota = avaliarExpressao(tratamento.expressaoAliquota, {
      aliquota: valor,
      percentualReducao: redFracao,
      quantidade,
    })
  }
  aliquota = publicarAliquota(aliquota)
  const efetiva = tratamento.expressaoAliquotaEfetiva
    ? publicarAliquota(
        avaliarExpressao(tratamento.expressaoAliquotaEfetiva, {
          aliquota,
          percentualReducao: redFracao,
          pRedutorCompraGov: pRedutor,
          quantidade,
        }),
      )
    : aliquota
  const ambiente: Record<string, Dec> = {
    baseCalculoInformada: baseInformada,
    impostoSeletivoInformado: isInformado,
    impostoSeletivoCalculado: isCalculado,
    quantidade,
    aliquota,
    aliquotaEfetiva: efetiva,
    percentualReducao: redFracao,
    redutor: ZERO,
  }
  let base = arredondarValorFiscal(avaliarExpressao(tratamento.expressaoBaseCalculo, ambiente))
  if (base.menorQue(ZERO)) base = ZERO
  ambiente.baseCalculo = base
  const exato = avaliarExpressao(tratamento.expressaoTributoCalculado, ambiente)
  const calculado = arredondarValorFiscal(exato)
  let devido = tratamento.expressaoTributoDevido
    ? arredondarValorFiscal(avaliarExpressao(tratamento.expressaoTributoDevido, { ...ambiente, tributoCalculado: calculado }))
    : calculado
  let dif: TributoCalculado["dif"] = null
  if (tratamento.expressaoPercentualDiferimento && tratamento.expressaoValorDiferimento) {
    const pDif = publicarAliquota(avaliarExpressao(tratamento.expressaoPercentualDiferimento, ambiente))
    const vDif = arredondarValorFiscal(
      avaliarExpressao(tratamento.expressaoValorDiferimento, {
        ...ambiente,
        percentualDiferimento: pDif,
        tributoCalculado: exato,
      }),
    )
    devido = calculado.sub(vDif)
    if (devido.menorQue(ZERO)) devido = ZERO
    dif = { pontos: fracaoParaPercentual(pDif), valor: vDif }
  }
  return {
    aliq: fracaoParaPercentual(aliquota),
    efet: fracaoParaPercentual(efetiva),
    red,
    base,
    devido,
    dif,
    gred: classificacao.grupoReducao,
    gibs: classificacao.grupoIbsCbs,
  }
}

function montarGrupo(
  cbs: TributoCalculado,
  uf: TributoCalculado,
  mun: TributoCalculado,
  regular: { cst: string; cClassTrib: string } | null,
  compra: Compra | null,
): Record<string, Json> {
  const temRegular = regular != null
  let vUf = temRegular ? ZERO : uf.devido
  let vMun = temRegular ? ZERO : mun.devido
  let vCbs = temRegular ? ZERO : cbs.devido
  let efetUf = uf.efet
  let efetMun = mun.efet
  let efetCbs = cbs.efet
  if (compra && !temRegular) {
    const redistribuido = redistribuir(compra, cbs.efet, uf.efet, mun.efet)
    efetCbs = redistribuido.cbs
    efetUf = redistribuido.uf
    efetMun = redistribuido.mun
    vCbs = valorPelaAliquota(cbs.base, efetCbs)
    vUf = valorPelaAliquota(uf.base, efetUf)
    vMun = valorPelaAliquota(mun.base, efetMun)
  }
  const grupo: Record<string, Json> = {
    vBC: cbs.base.formatarMoeda(),
    gIBSUF: grupoTributo(uf, "pIBSUF", "vIBSUF", vUf, efetUf, temRegular, compra != null && !temRegular),
    gIBSMun: grupoTributo(mun, "pIBSMun", "vIBSMun", vMun, efetMun, temRegular, compra != null && !temRegular),
    vIBS: vUf.add(vMun).formatarMoeda(),
    gCBS: grupoTributo(cbs, "pCBS", "vCBS", vCbs, efetCbs, temRegular, compra != null && !temRegular),
  }
  if (temRegular && regular) {
    grupo.gTribRegular = {
      CSTReg: regular.cst,
      cClassTribReg: regular.cClassTrib,
      pAliqEfetRegIBSUF: uf.efet.formatarAliquota(),
      vTribRegIBSUF: uf.devido.formatarMoeda(),
      pAliqEfetRegIBSMun: mun.efet.formatarAliquota(),
      vTribRegIBSMun: mun.devido.formatarMoeda(),
      pAliqEfetRegCBS: cbs.efet.formatarAliquota(),
      vTribRegCBS: cbs.devido.formatarMoeda(),
    }
  }
  if (compra && !temRegular) {
    grupo.gTribCompraGov = {
      pAliqIBSUF: uf.efet.formatarAliquota(),
      vTribIBSUF: uf.devido.formatarMoeda(),
      pAliqIBSMun: mun.efet.formatarAliquota(),
      vTribIBSMun: mun.devido.formatarMoeda(),
      pAliqCBS: cbs.efet.formatarAliquota(),
      vTribCBS: cbs.devido.formatarMoeda(),
    }
  }
  return grupo
}

function grupoTributo(
  resultado: TributoCalculado,
  chaveAliquota: string,
  chaveValor: string,
  valor: Dec,
  efetivaExibida: Dec,
  temRegular: boolean,
  forcarReducao: boolean,
): Record<string, Json> {
  const grupo: Record<string, Json> = {
    [chaveAliquota]: (temRegular ? ZERO : resultado.aliq).formatarAliquota(),
  }
  if (resultado.dif && !temRegular && !forcarReducao) {
    grupo.gDif = { pDif: resultado.dif.pontos.formatarAliquota(), vDif: resultado.dif.valor.formatarMoeda() }
  }
  if ((resultado.gred && !temRegular) || forcarReducao) {
    grupo.gRed = {
      pRedAliq: (resultado.gred ? resultado.red : ZERO).formatarAliquota(),
      pAliqEfet: efetivaExibida.formatarAliquota(),
    }
  }
  grupo[chaveValor] = valor.formatarMoeda()
  return grupo
}

function redistribuir(compra: Compra, cbs: Dec, uf: Dec, mun: Dec): { cbs: Dec; uf: Dec; mun: Dec } {
  if (!compra.redistribuir) return { cbs, uf, mun }
  const soma = cbs.add(uf).add(mun)
  if (compra.equivalente === "uniao") return { cbs: soma, uf: ZERO, mun: ZERO }
  const parcela = cbs.mul(percentualParaFracao(compra.transferencia))
  const cbsFinal = cbs.sub(parcela).quantizar(4)
  const recebedor = soma.sub(cbsFinal)
  if (compra.equivalente === "estado") return { cbs: cbsFinal, uf: recebedor, mun: ZERO }
  return { cbs: cbsFinal, uf: ZERO, mun: recebedor }
}

function valorPelaAliquota(base: Dec, aliquotaPontos: Dec): Dec {
  return arredondarValorFiscal(base.mul(percentualParaFracao(aliquotaPontos)))
}

function totalizar(objetos: Json[]): Json {
  let vIs = ZERO
  let temIs = false
  let vBc = ZERO
  let vDifUf = ZERO
  let vDifMun = ZERO
  let vDifCbs = ZERO
  let vUf = ZERO
  let vMun = ZERO
  let vCbs = ZERO
  for (const objeto of objetos) {
    const trib = objetoComo(objeto).tribCalc as Record<string, Json>
    if (trib.IS) {
      temIs = true
      vIs = vIs.add(Dec.parse(ler(trib.IS, "vIS")))
    }
    const grupo = (trib.IBSCBS as Record<string, Json> | undefined)?.gIBSCBS as Record<string, Json> | undefined
    if (!grupo) continue
    vBc = vBc.add(Dec.parse(String(grupo.vBC)))
    vUf = vUf.add(Dec.parse(ler(grupo.gIBSUF, "vIBSUF")))
    vMun = vMun.add(Dec.parse(ler(grupo.gIBSMun, "vIBSMun")))
    vCbs = vCbs.add(Dec.parse(ler(grupo.gCBS, "vCBS")))
    vDifUf = vDifUf.add(lerOpcional(grupo.gIBSUF, "gDif", "vDif"))
    vDifMun = vDifMun.add(lerOpcional(grupo.gIBSMun, "gDif", "vDif"))
    vDifCbs = vDifCbs.add(lerOpcional(grupo.gCBS, "gDif", "vDif"))
  }
  const ibs: Record<string, Json> = {
    vBCIBSCBS: vBc.formatarMoeda(),
    gIBS: {
      gIBSUF: { vDif: vDifUf.formatarMoeda(), vDevTrib: "0.00", vIBSUF: vUf.formatarMoeda() },
      gIBSMun: { vDif: vDifMun.formatarMoeda(), vDevTrib: "0.00", vIBSMun: vMun.formatarMoeda() },
      vIBS: vUf.add(vMun).formatarMoeda(),
      vCredPres: "0.00",
      vCredPresCondSus: "0.00",
    },
    gCBS: {
      vDif: vDifCbs.formatarMoeda(),
      vDevTrib: "0.00",
      vCBS: vCbs.formatarMoeda(),
      vCredPres: "0.00",
      vCredPresCondSus: "0.00",
    },
    gMono: {
      vIBSMono: "0.00",
      vCBSMono: "0.00",
      vIBSMonoReten: "0.00",
      vCBSMonoReten: "0.00",
      vIBSMonoRet: "0.00",
      vCBSMonoRet: "0.00",
    },
  }
  const tribCalc: Record<string, Json> = {}
  if (temIs) tribCalc.ISTot = { vIS: vIs.formatarMoeda() }
  tribCalc.IBSCBSTot = ibs
  return { tribCalc }
}

function objetoComo(valor: Json): Record<string, Json> {
  return valor as Record<string, Json>
}

function ler(valor: Json, chave: string): string {
  return String((valor as Record<string, Json>)[chave])
}

function lerOpcional(pai: Json, grupo: string, chave: string): Dec {
  const no = (pai as Record<string, Json>)[grupo] as Record<string, Json> | undefined
  if (!no || no[chave] == null) return ZERO
  return Dec.parse(String(no[chave]))
}

function formatarQuantidade(valor: Dec): string {
  const enxuto = valor.compactar()
  if (enxuto.scale <= 0) {
    const negativo = enxuto.coef < 0n
    const texto = (negativo ? -enxuto.coef : enxuto.coef).toString()
    return `${negativo ? "-" : ""}${texto}`
  }
  return valor.formatarCasas(4)
}

export const FONTE_RECEITA = TABELAS.fonte
