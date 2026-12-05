import { describe, expect, it } from "vitest";
import { parametrosPadrao } from "../data/parametros";
import { alertasAtivos, classificarEventos, estadoDoEvento } from "./calendario";

const hoje = new Date(2026, 11, 5);

describe("calendário da transição", () => {
  it("classifica o ano-teste, a CAE, o coletor e 2027 a partir de 05/12/2026", () => {
    const eventos = classificarEventos(parametrosPadrao.eventos, hoje);
    const porId = Object.fromEntries(eventos.map((evento) => [evento.id, evento.estado]));
    expect(porId["ano-teste-2026"]).toBe("em_curso");
    expect(porId["cnpj-tecnico-2026-11-30"]).toBe("passado");
    expect(porId["cae-cbs-2026-12-08"]).toBe("proximo");
    expect(porId["senado-cbs-2026-12-15"]).toBe("proximo");
    expect(porId["simples-cancelamento-2026-12-20"]).toBe("proximo");
    expect(porId["cbs-cobranca-2027-01-01"]).toBe("proximo");
    expect(porId["transicao-2029"]).toBe("futuro");
    expect(estadoDoEvento(eventos.find((item) => item.id === "cae-cbs-2026-12-08")!, hoje)).toBe("proximo");
  });

  it("conta como alerta o que é próximo ou está em curso, e some quando lido", () => {
    const eventos = classificarEventos(parametrosPadrao.eventos, hoje);
    const ativos = alertasAtivos(eventos, []);
    expect(ativos.map((item) => item.id)).toContain("cae-cbs-2026-12-08");
    expect(ativos.map((item) => item.id)).not.toContain("ano-teste-2026");
    expect(ativos.map((item) => item.id)).not.toContain("transicao-2030");
    const depois = alertasAtivos(eventos, ["cae-cbs-2026-12-08"]);
    expect(depois.map((item) => item.id)).not.toContain("cae-cbs-2026-12-08");
  });
});
