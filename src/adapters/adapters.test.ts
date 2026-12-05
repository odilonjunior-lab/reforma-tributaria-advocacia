import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMockAdvocaciaOS } from "./mock";
import { createProductionAdapter } from "./producao";
import { REFERENCIA_ADVOCACIAOS } from "./referencia";

function listar(diretorio: string): string[] {
  return readdirSync(diretorio).flatMap((nome) => {
    if (nome === "node_modules" || nome === "dist" || nome === ".git") return [];
    const caminho = join(diretorio, nome);
    if (statSync(caminho).isDirectory()) return listar(caminho);
    return [caminho];
  });
}

describe("adapter do AdvocaciaOS", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("documenta a referência e recusa o adapter de produção", () => {
    expect(REFERENCIA_ADVOCACIAOS.baseUrl).toContain("/api/agentes/v1");
    expect(REFERENCIA_ADVOCACIAOS.endpoints.map((item) => item.caminho)).toEqual([
      "/estado",
      "/prazos",
      "/propostas",
    ]);
    expect(() => createProductionAdapter()).toThrow(/não chama/i);
  });

  it("o mock responde com dado fictício e não usa a rede", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const api = createMockAdvocaciaOS();
    const estado = await api.getEstado();
    const prazos = await api.getPrazos();
    const criada = await api.criarProposta({
      clienteNome: "Cliente fictício da suíte",
      clienteTipo: "Pessoa física",
      regime: "Lucro presumido",
      modo: "Preço novo",
      valorInformado: 1000,
      resumo: "Teste",
      anos: [{ ano: 2027, clientePaga: 1100, liquido: 1000, porFora: 100 }],
    });
    expect(estado.aviso).toMatch(/fictíc/i);
    expect(estado.email.endsWith(".invalid")).toBe(true);
    expect(prazos[0]?.origem).toBe("mock");
    expect(criada.id).toMatch(/^prop-demo-/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("não há chamada à API real nem segredo no código", () => {
    const arquivos = listar(".").filter((arquivo) => /\.(ts|tsx|js|mjs|yml|md|json|css|html)$/.test(arquivo));
    expect(arquivos.length).toBeGreaterThan(10);
    for (const arquivo of arquivos) {
      const texto = readFileSync(arquivo, "utf8");
      expect(texto, arquivo).not.toMatch(/Bearer\s+[A-Za-z0-9_-]{20,}/);
      expect(texto, arquivo).not.toMatch(/ghp_[A-Za-z0-9]{20,}/);
      expect(texto, arquivo).not.toMatch(/github_pat_[A-Za-z0-9_]{20,}/);
      expect(texto, arquivo).not.toMatch(/sk-[A-Za-z0-9]{20,}/);
      expect(texto, arquivo).not.toMatch(/fetch\s*\(\s*["'`][^"'`]*advocaciaos/i);
      expect(texto, arquivo).not.toMatch(/axios\s*\([^)]*advocaciaos/i);
    }
  });
});
