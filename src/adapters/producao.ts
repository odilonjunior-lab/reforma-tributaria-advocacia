import type { AdvocaciaOSAdapter } from "./tipos";

/** Impede uso acidental da API real. O mock é o único adapter deste protótipo. */
export function createProductionAdapter(): AdvocaciaOSAdapter {
  throw new Error(
    "Adapter de produção desativado. Este protótipo não chama a API do AdvocaciaOS. Use createMockAdvocaciaOS().",
  );
}
