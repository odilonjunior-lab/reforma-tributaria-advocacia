import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createMockAdvocaciaOS } from "../adapters/mock";
import type { AdvocaciaOSAdapter, PropostaHonorarios } from "../adapters/tipos";
import { parametrosPadrao, parametrosValidos } from "../data/parametros";
import { clonar } from "../domain/format";
import type { DiagnosticoResultado, RespostasDiagnostico } from "../domain/diagnostico";
import type { Parametros } from "../domain/types";

const CHAVE_PARAMETROS = "rte-demo-parametros";
const CHAVE_LIDOS = "rte-demo-alertas-lidos";
const CHAVE_PROPOSTAS = "rte-demo-propostas";
const CHAVE_DIAGNOSTICO = "rte-demo-diagnostico";

interface DiagnosticoSalvo {
  respostas: RespostasDiagnostico;
  geradoEm: string;
}

interface AppState {
  parametros: Parametros;
  setParametros: (valor: Parametros) => void;
  restaurarParametros: () => void;
  lidos: string[];
  marcarLido: (id: string) => void;
  adapter: AdvocaciaOSAdapter;
  propostas: PropostaHonorarios[];
  recarregarPropostas: () => Promise<void>;
  diagnostico: DiagnosticoSalvo | null;
  resultado: DiagnosticoResultado | null;
  salvarDiagnostico: (respostas: RespostasDiagnostico, resultado: DiagnosticoResultado) => void;
}

const Contexto = createContext<AppState | null>(null);

function lerJson<T>(chave: string): T | null {
  try {
    const bruto = localStorage.getItem(chave);
    if (!bruto) return null;
    return JSON.parse(bruto) as T;
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [parametros, setParametrosEstado] = useState<Parametros>(() => {
    const salvo = lerJson<unknown>(CHAVE_PARAMETROS);
    return parametrosValidos(salvo) ? salvo : clonar(parametrosPadrao);
  });
  const [lidos, setLidos] = useState<string[]>(() => lerJson<string[]>(CHAVE_LIDOS) ?? []);
  const [propostas, setPropostas] = useState<PropostaHonorarios[]>([]);
  const [diagnostico, setDiagnostico] = useState<DiagnosticoSalvo | null>(
    () => lerJson<DiagnosticoSalvo>(CHAVE_DIAGNOSTICO),
  );
  const [resultado, setResultado] = useState<DiagnosticoResultado | null>(null);

  const adapter = useMemo(
    () =>
      createMockAdvocaciaOS({
        propostas: lerJson<PropostaHonorarios[]>(CHAVE_PROPOSTAS) ?? undefined,
        onChange: (lista) => {
          localStorage.setItem(CHAVE_PROPOSTAS, JSON.stringify(lista));
          setPropostas(lista);
        },
      }),
    [],
  );

  useEffect(() => {
    void adapter.listarPropostas().then(setPropostas);
  }, [adapter]);

  function setParametros(valor: Parametros) {
    setParametrosEstado(valor);
    localStorage.setItem(CHAVE_PARAMETROS, JSON.stringify(valor));
  }

  function restaurarParametros() {
    const copia = clonar(parametrosPadrao);
    setParametrosEstado(copia);
    localStorage.removeItem(CHAVE_PARAMETROS);
  }

  function marcarLido(id: string) {
    setLidos((atual) => {
      if (atual.includes(id)) return atual;
      const proximo = [...atual, id];
      localStorage.setItem(CHAVE_LIDOS, JSON.stringify(proximo));
      return proximo;
    });
  }

  function salvarDiagnostico(respostas: RespostasDiagnostico, saida: DiagnosticoResultado) {
    const salvo = { respostas, geradoEm: new Date().toISOString() };
    setDiagnostico(salvo);
    setResultado(saida);
    localStorage.setItem(CHAVE_DIAGNOSTICO, JSON.stringify(salvo));
  }

  async function recarregarPropostas() {
    setPropostas(await adapter.listarPropostas());
  }

  const valor: AppState = {
    parametros,
    setParametros,
    restaurarParametros,
    lidos,
    marcarLido,
    adapter,
    propostas,
    recarregarPropostas,
    diagnostico,
    resultado,
    salvarDiagnostico,
  };

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useApp(): AppState {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useApp fora do AppProvider");
  return valor;
}
