import { describe, expect, it } from "vitest"
import { Dec, publicarAliquota } from "./decimal"

describe("arredondamento HALF_EVEN", () => {
  it("desempata para o algarismo par", () => {
    expect(Dec.parse("1.5").quantizar(0).formatarCasas(0)).toBe("2")
    expect(Dec.parse("2.5").quantizar(0).formatarCasas(0)).toBe("2")
    expect(Dec.parse("3.5").quantizar(0).formatarCasas(0)).toBe("4")
  })

  it("corta 0,0825 em 0,08 e 0,12365 em 0,12", () => {
    expect(Dec.parse("0.0825").formatarMoeda()).toBe("0.08")
    expect(Dec.parse("0.12365").formatarMoeda()).toBe("0.12")
    expect(Dec.parse("16.8").formatarMoeda()).toBe("16.80")
  })

  it("publica a alíquota com quatro casas e a usa como fração", () => {
    const publicada = publicarAliquota(Dec.parse("0.0787276"))
    expect(publicada.mul(Dec.parse("100")).formatarAliquota()).toBe("7.8728")
    expect(Dec.parse("1200").mul(publicarAliquota(Dec.parse("0.0352"))).formatarMoeda()).toBe("42.24")
  })
})
