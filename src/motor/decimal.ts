/**
 * Decimal exato com arredondamento HALF_EVEN.
 *
 * A política numérica segue a calculadora da Receita Federal
 * (ArredondamentoUtils, commit 0d4b073): soma, subtração e multiplicação
 * não arredondam; a divisão usa 34 dígitos significativos; o valor fiscal
 * publicado tem 2 casas e a alíquota publicada tem 4. HALF_EVEN é a
 * convenção do projeto (ABNT NBR 5891). O art. 349, § 14, da LC 214/2025
 * trata só da fixação das alíquotas de referência pelo Senado.
 */

const POW10: bigint[] = [1n]
function pow10(n: number): bigint {
  while (POW10.length <= n) POW10.push(POW10[POW10.length - 1] * 10n)
  return POW10[n]
}

export class Dec {
  private constructor(
    readonly coef: bigint,
    readonly scale: number,
  ) {}

  static zero(): Dec {
    return new Dec(0n, 0)
  }

  static parse(text: string): Dec {
    const bruto = text.trim()
    if (!/^[+-]?\d+(\.\d+)?$/.test(bruto)) {
      throw new Error(`Decimal inválido: ${text}`)
    }
    const negativo = bruto.startsWith("-")
    const corpo = bruto.replace(/^[+-]/, "")
    const [inteiro, frac = ""] = corpo.split(".")
    const digitos = `${inteiro}${frac}`.replace(/^0+(?=\d)/, "")
    const coef = BigInt(digitos || "0") * (negativo ? -1n : 1n)
    return new Dec(coef, frac.length)
  }

  /** Converte um número JSON. Doze casas eliminam o ruído binário de alíquotas como 0,05 e 8,4. */
  static fromNumber(valor: number): Dec {
    if (!Number.isFinite(valor)) throw new Error("Número inválido.")
    return Dec.parse(valor.toFixed(12)).compactar()
  }

  static from(valor: number | string): Dec {
    return typeof valor === "number" ? Dec.fromNumber(valor) : Dec.parse(valor)
  }

  compactar(): Dec {
    let coef = this.coef
    let scale = this.scale
    while (scale > 0 && coef % 10n === 0n) {
      coef /= 10n
      scale -= 1
    }
    return new Dec(coef, scale)
  }

  neg(): Dec {
    return new Dec(-this.coef, this.scale)
  }

  abs(): Dec {
    return this.coef < 0n ? this.neg() : this
  }

  private alinhado(scale: number): bigint {
    if (scale < this.scale) throw new Error("Escala menor que a atual.")
    return this.coef * pow10(scale - this.scale)
  }

  add(outro: Dec): Dec {
    const scale = Math.max(this.scale, outro.scale)
    return new Dec(this.alinhado(scale) + outro.alinhado(scale), scale)
  }

  sub(outro: Dec): Dec {
    return this.add(outro.neg())
  }

  mul(outro: Dec): Dec {
    return new Dec(this.coef * outro.coef, this.scale + outro.scale)
  }

  /**
   * Divisão com 34 dígitos significativos além da maior escala, HALF_EVEN.
   * Divisões que terminam (como /100) permanecem exatas.
   */
  div(outro: Dec): Dec {
    if (outro.coef === 0n) throw new Error("Divisão por zero.")
    const resultScale = Math.max(this.scale, outro.scale, 0) + 34
    const shift = resultScale + outro.scale - this.scale
    const numerador = this.coef * pow10(shift)
    const denominador = outro.coef
    const negativo = (numerador < 0n) !== (denominador < 0n)
    const dividendo = numerador < 0n ? -numerador : numerador
    const divisor = denominador < 0n ? -denominador : denominador
    let quociente = dividendo / divisor
    const resto = dividendo % divisor
    const dobro = resto * 2n
    if (dobro > divisor || (dobro === divisor && (quociente & 1n) === 1n)) quociente += 1n
    return new Dec(negativo ? -quociente : quociente, resultScale).compactar()
  }

  quantizar(casas: number): Dec {
    if (this.scale === casas) return this
    if (this.scale < casas) return new Dec(this.coef * pow10(casas - this.scale), casas)
    const drop = this.scale - casas
    const fator = pow10(drop)
    const negativo = this.coef < 0n
    const absoluto = negativo ? -this.coef : this.coef
    let quociente = absoluto / fator
    const resto = absoluto % fator
    const dobro = resto * 2n
    if (dobro > fator || (dobro === fator && (quociente & 1n) === 1n)) quociente += 1n
    return new Dec(negativo ? -quociente : quociente, casas)
  }

  comparar(outro: Dec): number {
    const scale = Math.max(this.scale, outro.scale)
    const a = this.alinhado(scale)
    const b = outro.alinhado(scale)
    return a < b ? -1 : a > b ? 1 : 0
  }

  menorQue(outro: Dec): boolean {
    return this.comparar(outro) < 0
  }

  ehZero(): boolean {
    return this.coef === 0n
  }

  formatarCasas(casas: number): string {
    const q = this.quantizar(casas)
    const negativo = q.coef < 0n
    const absoluto = (negativo ? -q.coef : q.coef).toString().padStart(casas + 1, "0")
    const inteiro = casas === 0 ? absoluto : absoluto.slice(0, -casas)
    const frac = casas === 0 ? "" : absoluto.slice(-casas)
    return `${negativo ? "-" : ""}${inteiro}${casas ? `.${frac}` : ""}`
  }

  /** Valor fiscal, tipo 13v2. */
  formatarMoeda(): string {
    return this.formatarCasas(2)
  }

  /** Alíquota publicada, tipo 3v2-4: mínimo 2 casas, máximo 4, sem zeros à direita. */
  formatarAliquota(): string {
    const negativo = this.coef < 0n
    const texto = this.abs().formatarCasas(4)
    const [inteiro, frac = ""] = texto.split(".")
    const enxuto = frac.replace(/0+$/, "")
    const mostrado = enxuto.length < 2 ? enxuto.padEnd(2, "0") : enxuto
    return `${negativo ? "-" : ""}${inteiro}.${mostrado}`
  }
}

export const CEM = Dec.parse("100")
export const ZERO = Dec.zero()

/** Pontos percentuais → fração, exata. */
export function percentualParaFracao(pontos: Dec): Dec {
  return pontos.div(CEM)
}

/** Fração → pontos percentuais, exata. */
export function fracaoParaPercentual(fracao: Dec): Dec {
  return fracao.mul(CEM)
}

/**
 * Alíquota que segue na conta: arredonda os pontos a 4 casas e devolve a fração.
 * É o `publicarAliquota` de CalculoCbsIbsService.
 */
export function publicarAliquota(fracao: Dec): Dec {
  return percentualParaFracao(fracaoParaPercentual(fracao).quantizar(4))
}

export function arredondarValorFiscal(valor: Dec): Dec {
  return valor.quantizar(2)
}
