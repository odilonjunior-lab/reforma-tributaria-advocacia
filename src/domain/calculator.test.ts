import { describe, expect, it } from "vitest";
import { clonar } from "./format";
import { parametrosPadrao } from "../data/parametros";
import { calcularHonorarios, hipoteseValorUai } from "./calculator";
import type { EntradaCalculadora, LinhaAno, Parametros } from "./types";

function entrada(parcial: Partial<EntradaCalculadora> = {}): EntradaCalculadora {
  return {
    modo: "preservar_liquido",
    valor: 10_000,
    regime: "lucro_presumido",
    cliente: "pf",
    reducaoArt127: true,
    issModo: "percentual",
    issAliquota: 0,
    issFixoMensal: 0,
    creditosInsumos: 0,
    obrigacoesAcessorias2026: true,
    ...parcial,
  };
}

function ano(resultado: ReturnType<typeof calcularHonorarios>, year: number): LinhaAno {
  if (!resultado.ok) throw new Error(resultado.erro);
  const linha = resultado.anos.find((item) => item.ano === year);
  if (!linha) throw new Error(`ano ${year} ausente`);
  return linha;
}

describe("hipótese publicada do Valor/UAI", () => {
  it("reproduz a conta simplificada de R$ 30 mil no lucro presumido", () => {
    const conta = hipoteseValorUai(30_000);
    expect(conta.cbsSimplificada).toBeCloseTo(0.0791, 6);
    expect(conta.liquidoAtual).toBeCloseTo(28_905, 6);
    expect(conta.queda).toBeGreaterThan(1_100);
    expect(conta.queda).toBeLessThan(1_110);
    expect(conta.precoParaPreservar).toBeGreaterThan(31_190);
    expect(conta.precoParaPreservar).toBeLessThan(31_200);
  });
});

describe("regras da calculadora", () => {
  it("em 2027 subtrai 0,1 ponto percentual antes da redução de 30%", () => {
    const linha = ano(calcularHonorarios(entrada()), 2027);
    const cheia = 0.113468 - 0.001;
    expect(linha.cbsAliquotaCheia).toBeCloseTo(cheia, 10);
    expect(linha.cbsAliquotaEfetiva).toBeCloseTo(cheia * 0.7, 10);
    expect(linha.cbsAliquotaEfetiva).not.toBeCloseTo(0.113468 * 0.7 - 0.001, 6);
    expect(linha.ibsAliquotaEfetiva).toBeCloseTo(0.001, 10);
    expect(linha.cbsProvisoria).toBe(true);
    expect(linha.ibsEstimada).toBe(false);
  });

  it("aplica a redução de 30% sobre a alíquota, não sobre a base", () => {
    const com = ano(calcularHonorarios(entrada({ reducaoArt127: true, issAliquota: 0 })), 2027);
    const sem = ano(calcularHonorarios(entrada({ reducaoArt127: false, issAliquota: 0 })), 2027);
    expect(com.base).toBeCloseTo(sem.base, 6);
    expect(com.valorCbs / sem.valorCbs).toBeCloseTo(0.7, 8);
    expect(com.cbsAliquotaEfetiva / sem.cbsAliquotaEfetiva).toBeCloseTo(0.7, 8);
  });

  it("preserva o líquido quando o tributo novo é cobrado por fora", () => {
    const linha = ano(calcularHonorarios(entrada({ valor: 28_905, issAliquota: 0, cliente: "pf" })), 2027);
    expect(linha.liquidoEscritorio).toBeCloseTo(28_905, 4);
    expect(linha.clientePaga).toBeCloseTo(28_905 * (1 + linha.cbsAliquotaCobrada + linha.ibsAliquotaCobrada), 4);
    expect(linha.clientePaga).toBeGreaterThan(31_200);
    expect(linha.efeitoCliente.fator).toBe(0);
    expect(linha.efeitoCliente.custo).toBeCloseTo(linha.clientePaga, 4);
  });

  it("dá crédito integral à PJ do regime regular e custo econômico igual à base", () => {
    const linha = ano(
      calcularHonorarios(entrada({ cliente: "pj_lucro_real", issAliquota: 0.05 })),
      2027,
    );
    expect(linha.efeitoCliente.fator).toBe(1);
    expect(linha.efeitoCliente.credito).toBeCloseTo(linha.porFora, 6);
    expect(linha.efeitoCliente.custo).toBeCloseTo(linha.base, 6);
  });

  it("não quantifica o crédito de cliente no Simples puro", () => {
    const linha = ano(
      calcularHonorarios(entrada({ regime: "lucro_presumido", cliente: "pj_simples_puro", issAliquota: 0 })),
      2027,
    );
    expect(linha.efeitoCliente.fator).toBeNull();
    expect(linha.efeitoCliente.custo).toBeNull();
  });

  it("não cobra o ano-teste de quem está no Simples", () => {
    const linha = ano(calcularHonorarios(entrada({ regime: "simples_puro" })), 2026);
    expect(linha.cbsAliquotaEfetiva).toBe(0);
    expect(linha.ibsAliquotaEfetiva).toBe(0);
    expect(linha.porFora).toBe(0);
    expect(linha.observacoes.some((item) => /simples/i.test(item))).toBe(true);
  });

  it("destaca 2026 e dispensa o recolhimento quando as obrigações são cumpridas", () => {
    const linha = ano(calcularHonorarios(entrada({ issAliquota: 0.05 })), 2026);
    expect(linha.cbsAliquotaEfetiva).toBeCloseTo(0.009, 8);
    expect(linha.ibsAliquotaEfetiva).toBeCloseTo(0.001, 8);
    expect(linha.cbsAliquotaCobrada).toBe(0);
    expect(linha.porFora).toBe(0);
    expect(linha.valorCbsDestacado).toBeGreaterThan(0);
    expect(linha.pisCofinsAliquota).toBeCloseTo(0.0365, 8);
    expect(linha.tags).toContain("recolhimento dispensado");
  });

  it("não aplica a redução de 30% sobre a alíquota-teste de 2026 por padrão", () => {
    const linha = ano(calcularHonorarios(entrada({ reducaoArt127: true })), 2026);
    expect(linha.cbsAliquotaEfetiva).toBeCloseTo(0.009, 8);
  });

  it("usa PIS/Cofins de 9,25% no lucro real só em 2026", () => {
    const antes = ano(calcularHonorarios(entrada({ regime: "lucro_real" })), 2026);
    const depois = ano(calcularHonorarios(entrada({ regime: "lucro_real" })), 2027);
    expect(antes.pisCofinsAliquota).toBeCloseTo(0.0925, 8);
    expect(depois.pisCofinsAliquota).toBe(0);
  });

  it("pessoa física autônoma não tem PIS/Cofins", () => {
    const linha = ano(calcularHonorarios(entrada({ regime: "pf_autonoma" })), 2026);
    expect(linha.pisCofinsAliquota).toBe(0);
  });

  it("no contrato fechado o cliente continua pagando o mesmo e o líquido cai", () => {
    const fechado = ano(
      calcularHonorarios(entrada({ modo: "contrato_fechado", valor: 10_000, issAliquota: 0 })),
      2027,
    );
    expect(fechado.clientePaga).toBeCloseTo(10_000, 6);
    expect(fechado.liquidoEscritorio).toBeLessThan(10_000);
    expect(fechado.base + fechado.porFora).toBeCloseTo(10_000, 4);
  });

  it("devolve o líquido alvo quando o contrato fechado usa o preço por fora equivalente", () => {
    const novo = ano(calcularHonorarios(entrada({ valor: 10_000, issAliquota: 0 })), 2027);
    const fechado = ano(
      calcularHonorarios(
        entrada({ modo: "contrato_fechado", valor: novo.clientePaga, issAliquota: 0 }),
      ),
      2027,
    );
    expect(fechado.liquidoEscritorio).toBeCloseTo(10_000, 4);
  });

  it("reduz o ISS a 60% em 2032 e o extingue em 2033", () => {
    const em2032 = ano(calcularHonorarios(entrada({ issAliquota: 0.05 })), 2032);
    const em2033 = ano(calcularHonorarios(entrada({ issAliquota: 0.05 })), 2033);
    expect(em2032.issAliquotaEfetiva).toBeCloseTo(0.03, 8);
    expect(em2033.issAliquotaEfetiva).toBe(0);
    expect(em2033.ibsAliquotaCheia).toBeCloseTo(0.165632, 8);
    expect(em2033.ibsEstimada).toBe(true);
    expect(em2033.cbsAliquotaEfetiva).toBeCloseTo(0.113468 * 0.7, 8);
  });

  it("sobe o IBS em 10, 20, 30 e 40 por cento da estimativa plena", () => {
    const resultado = calcularHonorarios(entrada({ issAliquota: 0 }));
    if (!resultado.ok) throw new Error(resultado.erro);
    const fracoes = [2029, 2030, 2031, 2032].map((year) => {
      const linha = resultado.anos.find((item) => item.ano === year)!;
      return linha.ibsAliquotaCheia / 0.165632;
    });
    expect(fracoes[0]).toBeCloseTo(0.1, 8);
    expect(fracoes[1]).toBeCloseTo(0.2, 8);
    expect(fracoes[2]).toBeCloseTo(0.3, 8);
    expect(fracoes[3]).toBeCloseTo(0.4, 8);
  });

  it("no Simples puro zera o por fora e mostra a referência do regime regular", () => {
    const linha = ano(calcularHonorarios(entrada({ regime: "simples_puro", issAliquota: 0.05 })), 2027);
    expect(linha.porFora).toBe(0);
    expect(linha.issAliquotaEfetiva).toBe(0);
    expect(linha.referenciaRegular).not.toBeNull();
    expect(linha.referenciaRegular!.porFora).toBeGreaterThan(0);
    expect(linha.referenciaRegular!.cbs).toBeCloseTo((0.113468 - 0.001) * 0.7, 8);
  });

  it("no Simples híbrido cobra CBS e IBS por fora", () => {
    const linha = ano(calcularHonorarios(entrada({ regime: "simples_hibrido", issAliquota: 0.05 })), 2027);
    expect(linha.porFora).toBeGreaterThan(0);
    expect(linha.referenciaRegular).toBeNull();
    expect(linha.issAliquotaEfetiva).toBe(0);
  });

  it("acompanha o ISS fixo uniprofissional até zerar em 2033", () => {
    const em2027 = ano(
      calcularHonorarios(
        entrada({
          issModo: "fixo_uniprofissional",
          issFixoMensal: 400,
          issAliquota: 0,
          valor: 10_000,
        }),
      ),
      2027,
    );
    const em2032 = ano(
      calcularHonorarios(
        entrada({ issModo: "fixo_uniprofissional", issFixoMensal: 400, valor: 10_000 }),
      ),
      2032,
    );
    const em2033 = ano(
      calcularHonorarios(
        entrada({ issModo: "fixo_uniprofissional", issFixoMensal: 400, valor: 10_000 }),
      ),
      2033,
    );
    expect(em2027.issFixo).toBeCloseTo(400, 6);
    expect(em2027.liquidoEscritorio).toBeCloseTo(10_000, 4);
    expect(em2032.issFixo).toBeCloseTo(240, 6);
    expect(em2033.issFixo).toBe(0);
  });

  it("crédito de insumos aumenta o líquido e não muda o que o cliente paga", () => {
    const sem = ano(calcularHonorarios(entrada({ issAliquota: 0, creditosInsumos: 0 })), 2027);
    const com = ano(calcularHonorarios(entrada({ issAliquota: 0, creditosInsumos: 0.5 })), 2027);
    expect(com.clientePaga).toBeCloseTo(sem.clientePaga, 4);
    expect(com.liquidoEscritorio).toBeGreaterThan(sem.liquidoEscritorio);
    expect(com.remessa).toBeCloseTo(sem.porFora * 0.5, 4);
  });

  it("lê a alíquota do arquivo de parâmetros", () => {
    const editado: Parametros = clonar(parametrosPadrao);
    editado.aliquotas.cbsReferencia2027.valor = 0.1;
    editado.aliquotas.cbsReferencia2027.status = "vigente";
    const linha = ano(calcularHonorarios(entrada(), editado), 2027);
    expect(linha.cbsAliquotaCheia).toBeCloseTo(0.1 - 0.001, 10);
    expect(linha.cbsProvisoria).toBe(false);
  });

  it("recusa valor zero", () => {
    const saida = calcularHonorarios(entrada({ valor: 0 }));
    expect(saida.ok).toBe(false);
  });

  it("publica CBS e IBS do documento com o arredondamento da Receita", () => {
    const linha = ano(calcularHonorarios(entrada({ issAliquota: 0 })), 2027);
    expect(linha.documentoFiscal.cClassTrib).toBe("000001");
    expect(linha.documentoFiscal.vCBS).toMatch(/^\d+\.\d{2}$/);
    expect(Number(linha.documentoFiscal.vCBS)).toBeCloseTo(linha.base * linha.cbsAliquotaEfetiva, 1);
    expect(Number(linha.documentoFiscal.vIBSUF)).toBeCloseTo(Number(linha.documentoFiscal.vIBSMun), 2);
    const teste = ano(calcularHonorarios(entrada({ issAliquota: 0 })), 2026);
    expect(teste.documentoFiscal.vIBSMun).toBe("0.00");
    expect(Number(teste.documentoFiscal.vCBS)).toBeGreaterThan(0);
    expect(teste.porFora).toBe(0);
  });

  it("administração pública não recebe crédito e cita o reequilíbrio administrativo", () => {
    const linha = ano(calcularHonorarios(entrada({ cliente: "administracao_publica", issAliquota: 0 })), 2027);
    expect(linha.efeitoCliente.fator).toBe(0);
    expect(linha.efeitoCliente.custo).toBeCloseTo(linha.clientePaga, 4);
    expect(linha.efeitoCliente.nota).toMatch(/373/);
  });
});
