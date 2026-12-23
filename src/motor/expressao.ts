import { Dec, ZERO } from "./decimal"

/**
 * Avaliador das expressões aritméticas gravadas em TRATAMENTO_TRIBUTARIO.
 * Aceita números, identificadores e + - * / com parênteses. A conta é exata;
 * quem chama arredonda o número publicado. Variável ausente vale zero, como
 * o `requireNonNullElse(..., ZERO)` da calculadora da Receita.
 */
export function avaliarExpressao(expressao: string | null | undefined, variaveis: Record<string, Dec>): Dec {
  const texto = (expressao ?? "").replace(/\s+/g, "")
  if (!texto) return ZERO
  const parser = new Parser(texto, variaveis)
  const valor = parser.expressao()
  if (parser.resto()) throw new Error(`Expressão não consumida: ${expressao}`)
  return valor
}

export function expressaoUsaAliquota(expressao: string | null | undefined): boolean {
  return Boolean(expressao && /\baliquota\b/.test(expressao))
}

class Parser {
  private i = 0

  constructor(
    private readonly texto: string,
    private readonly variaveis: Record<string, Dec>,
  ) {}

  resto(): string {
    return this.texto.slice(this.i)
  }

  private peek(): string {
    return this.i < this.texto.length ? this.texto[this.i] : ""
  }

  expressao(): Dec {
    let valor = this.termo()
    while (this.peek() === "+" || this.peek() === "-") {
      const op = this.peek()
      this.i += 1
      const direito = this.termo()
      valor = op === "+" ? valor.add(direito) : valor.sub(direito)
    }
    return valor
  }

  private termo(): Dec {
    let valor = this.fator()
    while (this.peek() === "*" || this.peek() === "/") {
      const op = this.peek()
      this.i += 1
      const direito = this.fator()
      valor = op === "*" ? valor.mul(direito) : valor.div(direito)
    }
    return valor
  }

  private fator(): Dec {
    if (this.peek() === "(") {
      this.i += 1
      const valor = this.expressao()
      if (this.peek() !== ")") throw new Error("Parêntese não fechado.")
      this.i += 1
      return valor
    }
    if (this.peek() === "-") {
      this.i += 1
      return this.fator().neg()
    }
    if (this.digito() || this.peek() === ".") {
      const inicio = this.i
      while (this.digito() || this.peek() === ".") this.i += 1
      return Dec.parse(this.texto.slice(inicio, this.i))
    }
    const inicio = this.i
    while (this.i < this.texto.length && /[A-Za-z0-9_]/.test(this.texto[this.i])) this.i += 1
    const nome = this.texto.slice(inicio, this.i)
    if (!nome) throw new Error(`Caractere inesperado em expressão: ${this.peek() || "fim"}`)
    return this.variaveis[nome] ?? ZERO
  }

  private digito(): boolean {
    const c = this.peek()
    return c >= "0" && c <= "9"
  }
}
