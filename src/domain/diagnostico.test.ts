import { describe, expect, it } from "vitest";
import { parametrosPadrao } from "../data/parametros";
import { avaliarDiagnostico, RESPOSTAS_INICIAIS, type RespostasDiagnostico } from "./diagnostico";

const hoje = new Date(2026, 11, 5);

function respostas(parcial: Partial<RespostasDiagnostico>): RespostasDiagnostico {
  return { ...RESPOSTAS_INICIAIS, ...parcial };
}

describe("diagnóstico", () => {
  it("marca a redução como provável quando os cinco requisitos estão presentes", () => {
    const resultado = avaliarDiagnostico(respostas({}), parametrosPadrao.eventos, hoje);
    expect(resultado.reducao).toBe("provavel");
    expect(resultado.requisitosFalhos).toHaveLength(0);
    expect(resultado.pontos.some((ponto) => ponto.id === "clausula")).toBe(true);
  });

  it("marca risco quando há sócio pessoa jurídica", () => {
    const resultado = avaliarDiagnostico(respostas({ semSocioPj: false }), parametrosPadrao.eventos, hoje);
    expect(resultado.reducao).toBe("em_risco");
    expect(resultado.requisitosFalhos.some((item) => /pessoa jurídica/i.test(item))).toBe(true);
    expect(resultado.pontos.some((ponto) => ponto.id === "art-127")).toBe(true);
  });

  it("leva o Simples indeciso ao prazo de 20/12/2026", () => {
    const resultado = avaliarDiagnostico(
      respostas({
        regime: "simples_puro",
        opcaoHibrido: "nao_decidiu",
        forma: "sociedade",
      }),
      parametrosPadrao.eventos,
      hoje,
    );
    expect(resultado.pontos.some((ponto) => ponto.id === "simples")).toBe(true);
    expect(resultado.passos.some((passo) => passo.id === "simples-cancelamento-2026-12-20")).toBe(true);
  });

  it("alerta CNPJ técnico para a pessoa física que ainda não tem", () => {
    const resultado = avaliarDiagnostico(
      respostas({
        forma: "pf",
        regime: "pf_autonoma",
        temCnpjTecnico: false,
        opcaoHibrido: "nao_se_aplica",
      }),
      parametrosPadrao.eventos,
      hoje,
    );
    expect(resultado.pontos.some((ponto) => ponto.id === "cnpj")).toBe(true);
    expect(resultado.passos.some((passo) => passo.id === "cnpj-tecnico-2026-11-30")).toBe(true);
    expect(resultado.reducao).toBe("provavel");
  });

  it("não trata o Simples puro escolhido como preço com redução por fora", () => {
    const resultado = avaliarDiagnostico(
      respostas({ regime: "simples_puro", opcaoHibrido: "puro" }),
      parametrosPadrao.eventos,
      hoje,
    );
    expect(resultado.reducao).toBe("nao_aplicada_no_simples_puro");
  });
});
