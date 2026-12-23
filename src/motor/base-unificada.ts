import { Dec } from "./decimal"
import { ErroMotor } from "./catalogo"

/**
 * Componentes da base de cálculo unificada da NF-e e da NFC-e.
 * Vigência, natureza e bases copiadas de ElementoBaseCalculo.java da
 * calculadora da Receita (commit 0d4b073). A ordem é a da declaração do enum,
 * porque o conjunto Java é um Set e a ordem dos avisos não é normativa.
 */
const ELEMENTOS: Elemento[] = [
  el("vProd", "soma", ["rg", "is", "sn"], null, 2026, 2033, [55, 65]),
  el("vFrete", "soma", ["rg", "is", "sn"], null, 2026, 2033, [55, 65]),
  el("vSeg", "soma", ["rg", "is", "sn"], null, 2026, 2033, [55, 65]),
  el("vOutro", "soma", ["rg", "is", "sn"], null, 2026, 2033, [55, 65]),
  el("vII", "soma", ["rg", "is"], "bem", 2026, 2033, [55]),
  el("vIS", "soma", ["rg", "sn"], null, 2027, 2033, [55, 65]),
  el("vDesc", "subtrai", ["rg", "is", "sn"], null, 2026, 2033, [55, 65]),
  el("vPIS", "subtrai", ["rg", "is"], null, 2026, 2026, [55, 65]),
  el("vCOFINS", "subtrai", ["rg", "is"], null, 2026, 2026, [55, 65]),
  el("vICMS", "subtrai", ["rg", "is"], "bem", 2026, 2032, [55, 65]),
  el("vICMSUFDest", "subtrai", ["rg", "is"], "bem", 2026, 2032, [55]),
  el("vFCP", "subtrai", ["rg", "is"], "bem", 2026, 2032, [55, 65]),
  el("vFCPUFDest", "subtrai", ["rg", "is"], "bem", 2026, 2032, [55]),
  el("vICMSMono", "subtrai", ["rg", "is"], "bem", 2026, 2032, [55, 65]),
  el("vISSQN", "subtrai", ["rg", "is"], "servico", 2026, 2032, [55, 65]),
]

type BaseNome = "rg" | "is" | "sn"
type Natureza = "bem" | "servico"

interface Elemento {
  tag: string
  operacao: "soma" | "subtrai"
  bases: BaseNome[]
  natureza: Natureza | null
  anoInicio: number
  anoFim: number
  tipos: number[]
}

function el(
  tag: string,
  operacao: "soma" | "subtrai",
  bases: BaseNome[],
  natureza: Natureza | null,
  anoInicio: number,
  anoFim: number,
  tipos: number[],
): Elemento {
  return { tag, operacao, bases, natureza, anoInicio, anoFim, tipos }
}

export interface EntradaBaseUnificada {
  anoFatoGerador: number
  tipoDocumento: number
  natureza: Natureza
  [campo: string]: number | string | undefined
}

export interface SaidaBaseUnificada {
  baseRG: string
  baseIS: string
  baseSN: string
  avisos: string[]
}

/**
 * Três bases do regime regular: IBS/CBS (`baseRG`), Imposto Seletivo (`baseIS`)
 * e Simples (`baseSN`). O valor publicado tem 2 casas, HALF_EVEN.
 */
export function calcularBaseUnificada(entrada: EntradaBaseUnificada): SaidaBaseUnificada {
  const ano = entrada.anoFatoGerador
  const tipo = entrada.tipoDocumento
  const natureza = entrada.natureza
  if (tipo !== 55 && tipo !== 65) {
    throw new ErroMotor("TIPO_DOCUMENTO", "Tipo de documento deve ser 55 (NF-e) ou 65 (NFC-e).")
  }
  if (natureza !== "bem" && natureza !== "servico") {
    throw new ErroMotor("NATUREZA", "Natureza deve ser bem ou servico.")
  }
  const soma: Record<BaseNome, Dec> = { rg: Dec.zero(), is: Dec.zero(), sn: Dec.zero() }
  const subtrai: Record<BaseNome, Dec> = { rg: Dec.zero(), is: Dec.zero(), sn: Dec.zero() }
  const avisos: string[] = []

  for (const elemento of ELEMENTOS) {
    const bruto = entrada[elemento.tag]
    const valor = typeof bruto === "number" ? Dec.fromNumber(bruto) : null
    const compoe =
      ano >= elemento.anoInicio &&
      ano <= elemento.anoFim &&
      (elemento.natureza == null || elemento.natureza === natureza) &&
      elemento.tipos.includes(tipo)
    if (!compoe) {
      if (valor && !valor.ehZero()) avisos.push(motivo(elemento, ano, natureza, tipo))
      continue
    }
    if (!valor || valor.ehZero()) continue
    const destino = elemento.operacao === "soma" ? soma : subtrai
    for (const base of elemento.bases) destino[base] = destino[base].add(valor)
  }

  return {
    baseRG: soma.rg.sub(subtrai.rg).formatarMoeda(),
    baseIS: soma.is.sub(subtrai.is).formatarMoeda(),
    baseSN: soma.sn.sub(subtrai.sn).formatarMoeda(),
    avisos,
  }
}

function motivo(elemento: Elemento, ano: number, natureza: Natureza, tipo: number): string {
  if (ano < elemento.anoInicio || ano > elemento.anoFim) {
    return `Campo ${elemento.tag} não compõe as bases para o ano ${ano} (vigência ${elemento.anoInicio}–${elemento.anoFim}) e foi ignorado no cálculo`
  }
  if (elemento.natureza != null && elemento.natureza !== natureza) {
    return `Campo ${elemento.tag} não compõe as bases para a natureza ${natureza} (aplicável apenas a ${elemento.natureza}) e foi ignorado no cálculo`
  }
  return `Campo ${elemento.tag} não compõe as bases para o documento modelo ${tipo} e foi ignorado no cálculo`
}
