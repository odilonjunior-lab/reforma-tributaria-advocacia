import { describe, expect, it } from "vitest";
import { EXEMPLO_PROBLEMATICO, MINUTAS } from "../data/clausulas";
import { revisarContrato } from "./revisor";

describe("revisor de cláusula", () => {
  it("aponta tributos inclusos, reequilíbrio privado, sucumbência e crédito de pessoa física", () => {
    const revisao = revisarContrato(EXEMPLO_PROBLEMATICO, { tipo: "mensal", clientePf: true });
    const ids = revisao.achados.map((item) => item.id);
    expect(ids).toContain("tributos-inclusos");
    expect(ids).toContain("reequilibrio-privado");
    expect(ids).toContain("sucumbencia-certa");
    expect(ids).toContain("credito-pf");
    expect(ids).toContain("reducao-como-desconto");
    expect(revisao.resumo.altas).toBeGreaterThanOrEqual(2);
    expect(revisao.achados.find((item) => item.id === "tributos-inclusos")?.citacaoIds.length).toBeGreaterThan(0);
  });

  it("não marca a minuta mensal referencial como problema de alta", () => {
    const mensal = MINUTAS.find((item) => item.id === "mensal");
    if (!mensal) throw new Error("minuta ausente");
    const revisao = revisarContrato(mensal.texto, { tipo: "mensal", clientePf: false });
    expect(revisao.resumo.altas).toBe(0);
    expect(revisao.achados.find((item) => item.id === "reequilibrio-privado")).toBeUndefined();
    expect(revisao.sinais.some((item) => /líquido|por fora|privado/i.test(item))).toBe(true);
  });

  it("pede base de cálculo na minuta de êxito incompleta", () => {
    const revisao = revisarContrato(
      "No êxito, o advogado receberá 20% do proveito econômico, com tributos inclusos.",
      { tipo: "exito", clientePf: true },
    );
    expect(revisao.achados.map((item) => item.id)).toContain("exito-sem-base");
  });

  it("aceita a minuta de êxito que trata a sucumbência como discussão", () => {
    const exito = MINUTAS.find((item) => item.id === "exito");
    if (!exito) throw new Error("minuta ausente");
    const revisao = revisarContrato(exito.texto, { tipo: "exito", clientePf: true });
    expect(revisao.achados.find((item) => item.id === "sucumbencia-certa")).toBeUndefined();
    expect(revisao.sinais.some((item) => /sucumb/i.test(item))).toBe(true);
    expect(revisao.resumo.altas).toBe(0);
  });

  it("recusa texto vazio", () => {
    const revisao = revisarContrato("   ", { tipo: "generico", clientePf: false });
    expect(revisao.achados[0]?.id).toBe("vazio");
  });
});
