import { describe, expect, it } from "vitest"
import entradaVarios from "./fixtures/varios-itens-entrada.json"
import esperadoVarios from "./fixtures/varios-itens-esperado.json"
import compra from "./fixtures/compra-governamental.json"
import { calcularBaseUnificada } from "./base-unificada"
import { calcularOperacao, type EntradaOperacao } from "./calcular"
import { aliquotaReferencia, reducaoArt127 } from "./catalogo"
import { Dec } from "./decimal"
import { calcularHttp } from "./http"

const casosCompra = compra as Array<{ id: string; entrada: EntradaOperacao; esperado: unknown }>

describe("regressão da calculadora da Receita", () => {
  it("reproduz os 262 itens do gabarito Teste_Varios_Itens, campo a campo", () => {
    const obtido = calcularOperacao(entradaVarios as EntradaOperacao)
    const divergencias = diferencas(obtido, esperadoVarios)
    expect(divergencias, divergencias.slice(0, 12).join("\n")).toEqual([])
  })

  it("reproduz as seis compras governamentais do gabarito", () => {
    const falhas: string[] = []
    for (const caso of casosCompra) {
      const obtido = calcularOperacao(caso.entrada)
      const lista = diferencas(obtido, caso.esperado).map((linha) => `${caso.id}: ${linha}`)
      falhas.push(...lista)
    }
    expect(falhas, falhas.slice(0, 12).join("\n")).toEqual([])
  })
})

describe("exemplo publicado em docs/exemplos.md", () => {
  const operacao: EntradaOperacao = {
    id: "6194602ea71cbf9431c236de4409d920",
    versao: "1.0.0",
    dhFatoGerador: "2027-03-10T10:00:00-03:00",
    municipio: 4314902,
    uf: "RS",
    itens: [
      {
        numero: 1,
        ncm: "10063021",
        cst: "200",
        cClassTrib: "200003",
        baseCalculo: 100,
        quantidade: 20,
        unidade: "KG",
        aliquotasNominais: { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
      },
      {
        numero: 2,
        ncm: "22030000",
        cst: "000",
        cClassTrib: "000001",
        quantidade: 12,
        unidade: "LT",
        impostoSeletivo: {
          cst: "000",
          cClassTrib: "000001",
          baseCalculo: 150,
          quantidade: 12,
          unidade: "LT",
          impostoInformado: 15,
        },
        aliquotasNominais: {
          cbs: 8.8,
          ibsEstadual: 0.05,
          ibsMunicipal: 0.05,
          impostoSeletivo: { adValorem: 10 },
        },
      },
      {
        numero: 3,
        nbs: "122011200",
        cst: "200",
        cClassTrib: "200028",
        baseCalculo: 1200,
        aliquotasNominais: { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
      },
    ],
  }

  it("fecha o arroz, a cerveja e a educação com o total publicado", () => {
    const saida = calcularOperacao(operacao)
    const itens = saida.objetos
    expect(ler(itens[0], "gCBS.vCBS")).toBe("0.00")
    expect(ler(itens[0], "gCBS.gRed.pRedAliq")).toBe("100.00")
    expect(ler(itens[0], "gCBS.gRed.pAliqEfet")).toBe("0.00")
    expect(ler(itens[1], "IS.vIS")).toBe("15.00")
    expect(ler(itens[1], "vBC")).toBe("165.00")
    expect(ler(itens[1], "gCBS.vCBS")).toBe("14.52")
    expect(ler(itens[1], "gIBSUF.vIBSUF")).toBe("0.08")
    expect(ler(itens[1], "vIBS")).toBe("0.16")
    expect(ler(itens[2], "vBC")).toBe("1200.00")
    expect(ler(itens[2], "gIBSUF.gRed.pAliqEfet")).toBe("0.02")
    expect(ler(itens[2], "gIBSUF.vIBSUF")).toBe("0.24")
    expect(ler(itens[2], "gCBS.gRed.pAliqEfet")).toBe("3.52")
    expect(ler(itens[2], "gCBS.vCBS")).toBe("42.24")
    expect(ler(itens[2], "vIBS")).toBe("0.48")
    const total = saida.total as { tribCalc: { ISTot: { vIS: string }; IBSCBSTot: { vBCIBSCBS: string; gIBS: { vIBS: string }; gCBS: { vCBS: string } } } }
    expect(total.tribCalc.ISTot.vIS).toBe("15.00")
    expect(total.tribCalc.IBSCBSTot.vBCIBSCBS).toBe("1465.00")
    expect(total.tribCalc.IBSCBSTot.gIBS.vIBS).toBe("0.64")
    expect(total.tribCalc.IBSCBSTot.gCBS.vCBS).toBe("56.76")
  })
})

describe("base unificada e alíquotas de 2026", () => {
  it("reproduz a base de 2027 do exemplo da Receita", () => {
    const base = calcularBaseUnificada({
      anoFatoGerador: 2027,
      tipoDocumento: 55,
      natureza: "bem",
      vProd: 1000,
      vFrete: 50,
      vSeg: 20,
      vOutro: 10,
      vDesc: 50,
      vIS: 30,
      vPIS: 9.25,
      vCOFINS: 46.25,
      vICMS: 180,
      vFCP: 10,
    })
    expect(base.baseRG).toBe("870.00")
    expect(base.baseIS).toBe("840.00")
    expect(base.baseSN).toBe("1060.00")
    expect(base.avisos[0]).toMatch(/vPIS/)
    expect(base.avisos[1]).toMatch(/vCOFINS/)
  })

  it("usa a referência de 2026 quando a alíquota não vem na operação", () => {
    expect(aliquotaReferencia("cbs", "2026-06-01")?.formatarAliquota()).toBe("0.90")
    expect(aliquotaReferencia("ibsUf", "2026-06-01")?.formatarAliquota()).toBe("0.10")
    expect(aliquotaReferencia("ibsMun", "2026-06-01")?.formatarAliquota()).toBe("0.00")
    expect(aliquotaReferencia("cbs", "2027-01-01")).toBeNull()
    const saida = calcularOperacao({
      dhFatoGerador: "2026-06-01T10:00:00-03:00",
      uf: "SP",
      municipio: 3550308,
      itens: [{ numero: 1, cst: "000", cClassTrib: "000001", baseCalculo: 1000 }],
    })
    expect(ler(saida.objetos[0], "gCBS.pCBS")).toBe("0.90")
    expect(ler(saida.objetos[0], "gCBS.vCBS")).toBe("9.00")
    expect(ler(saida.objetos[0], "gIBSUF.vIBSUF")).toBe("1.00")
    expect(ler(saida.objetos[0], "gIBSMun.vIBSMun")).toBe("0.00")
  })

  it("aplica os 30% do art. 127 sobre a alíquota da classificação 200056", () => {
    expect(reducaoArt127().comparar(Dec.parse("0.30"))).toBe(0)
    const saida = calcularOperacao({
      dhFatoGerador: "2027-02-01T10:00:00-03:00",
      uf: "SP",
      municipio: 3550308,
      itens: [
        {
          numero: 1,
          nbs: "1",
          cst: "200",
          cClassTrib: "200056",
          baseCalculo: 1000,
          aliquotasNominais: { cbs: 10, ibsEstadual: 1, ibsMunicipal: 1 },
        },
      ],
    })
    expect(ler(saida.objetos[0], "gCBS.gRed.pRedAliq")).toBe("30.00")
    expect(ler(saida.objetos[0], "gCBS.gRed.pAliqEfet")).toBe("7.00")
    expect(ler(saida.objetos[0], "gCBS.vCBS")).toBe("70.00")
    expect(ler(saida.objetos[0], "gIBSUF.vIBSUF")).toBe("7.00")
  })
})

describe("handler opcional", () => {
  it("responde 200 para uma operação e 422 para corpo vazio", () => {
    const ok = calcularHttp({
      dhFatoGerador: "2026-06-01T10:00:00-03:00",
      uf: "RJ",
      municipio: 3304557,
      itens: [{ numero: 1, cst: "000", cClassTrib: "000001", baseCalculo: 10 }],
    })
    expect(ok.status).toBe(200)
    expect(calcularHttp(null).status).toBe(422)
    expect(calcularHttp({ itens: [] }).status).toBe(422)
  })
})

function ler(objeto: unknown, caminho: string): string {
  const partes = caminho.split(".")
  let atual: unknown = objeto
  const trib = (atual as { tribCalc?: unknown }).tribCalc
  if (trib && partes[0] !== "tribCalc") atual = trib
  const ibs = (atual as { IBSCBS?: { gIBSCBS?: unknown }; IS?: unknown }).IBSCBS
  if (ibs && partes[0] !== "IBSCBS" && partes[0] !== "IS") {
    atual = partes[0] === "IS" ? (atual as { IS: unknown }).IS : ibs.gIBSCBS
    if (partes[0] === "IS") {
      // already selected
    }
  }
  if (partes[0] === "IS") atual = (objeto as { tribCalc: { IS: unknown } }).tribCalc.IS
  else if (partes[0] !== "vBC" && partes[0] !== "vIBS" && partes[0] !== "gCBS" && partes[0] !== "gIBSUF" && partes[0] !== "gIBSMun") {
    atual = (objeto as { tribCalc: { IBSCBS: { gIBSCBS: unknown } } }).tribCalc.IBSCBS.gIBSCBS
  } else {
    atual = (objeto as { tribCalc: { IBSCBS: { gIBSCBS: unknown } } }).tribCalc.IBSCBS.gIBSCBS
  }
  for (const parte of partes[0] === "IS" ? partes.slice(1) : partes) {
    atual = (atual as Record<string, unknown>)[parte]
  }
  return String(atual)
}

function diferencas(obtido: unknown, esperado: unknown, caminho = "$"): string[] {
  if (Object.is(obtido, esperado)) return []
  if (Array.isArray(obtido) || Array.isArray(esperado)) {
    if (!Array.isArray(obtido) || !Array.isArray(esperado) || obtido.length !== esperado.length) {
      return [`${caminho} listas ${Array.isArray(obtido) ? obtido.length : typeof obtido} vs ${Array.isArray(esperado) ? esperado.length : typeof esperado}`]
    }
    return obtido.flatMap((item, indice) => diferencas(item, esperado[indice], `${caminho}[${indice}]`))
  }
  if (obtido && esperado && typeof obtido === "object" && typeof esperado === "object") {
    const a = obtido as Record<string, unknown>
    const b = esperado as Record<string, unknown>
    const chaves = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()
    return chaves.flatMap((chave) => {
      if (!(chave in a)) return [`${caminho}.${chave} ausente no motor, Receita tem ${JSON.stringify(b[chave])}`]
      if (!(chave in b)) return [`${caminho}.${chave} extra no motor: ${JSON.stringify(a[chave])}`]
      return diferencas(a[chave], b[chave], `${caminho}.${chave}`)
    })
  }
  return [`${caminho} ${JSON.stringify(obtido)} !== ${JSON.stringify(esperado)}`]
}
