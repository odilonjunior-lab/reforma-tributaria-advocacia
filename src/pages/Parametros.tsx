import { useEffect, useState } from "react";
import { Badge, Disclaimer, PageHead } from "../components/ui";
import { parametrosPadrao, parametrosValidos } from "../data/parametros";
import { clonar } from "../domain/format";
import type { ParametroNumero, Parametros, StatusParametro } from "../domain/types";
import { useApp } from "../shell/contexto";

const STATUS: StatusParametro[] = [
  "vigente",
  "provisorio",
  "estimativa",
  "projecao",
  "em_discussao",
  "parametro_local",
  "interpretacao",
];

export function Parametros() {
  const { parametros, setParametros, restaurarParametros } = useApp();
  const [mensagem, setMensagem] = useState("");

  function alterarAliquota(id: keyof Parametros["aliquotas"], valorExibido: string) {
    const numero = Number(valorExibido.replace(",", "."));
    if (!Number.isFinite(numero)) return;
    const copia = clonar(parametros);
    copia.aliquotas[id].valor = numero / 100;
    setParametros(copia);
  }

  function alterarStatus(id: keyof Parametros["aliquotas"], status: StatusParametro) {
    const copia = clonar(parametros);
    copia.aliquotas[id].status = status;
    setParametros(copia);
  }

  function exportar() {
    const blob = new Blob([JSON.stringify(parametros, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `parametros-reforma-${parametros.versao}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importar(arquivo: File | undefined) {
    if (!arquivo) return;
    try {
      const json: unknown = JSON.parse(await arquivo.text());
      if (!parametrosValidos(json)) {
        setMensagem("O arquivo não tem a estrutura dos parâmetros deste protótipo.");
        return;
      }
      setParametros(json);
      setMensagem("Parâmetros importados neste navegador. O arquivo-padrão do projeto não foi alterado.");
    } catch {
      setMensagem("Não foi possível ler o JSON.");
    }
  }

  return (
    <div className="stack">
      <PageHead
        kicker="Arquivo-padrão e sobreposição local"
        title="Parâmetros"
        lede={`Versão de referência ${parametrosPadrao.versao}, consultada em ${parametros.consultadoEm}. A CBS de 2027 continua provisória até a resolução do Senado. Editar aqui grava só neste navegador.`}
      />
      <div className="row-actions">
        <button type="button" className="button" onClick={exportar}>
          Exportar JSON
        </button>
        <label className="button ghost">
          Importar JSON
          <input
            className="sr-only"
            type="file"
            accept="application/json"
            onChange={(evento) => void importar(evento.target.files?.[0])}
          />
        </label>
        <button
          type="button"
          className="button ghost"
          onClick={() => {
            restaurarParametros();
            setMensagem("Parâmetros restaurados para o arquivo-padrão.");
          }}
        >
          Restaurar padrão
        </button>
      </div>
      {mensagem ? <p>{mensagem}</p> : null}

      <section className="card">
        <h2>Alíquotas</h2>
        <div className="stack">
          {(Object.keys(parametros.aliquotas) as (keyof Parametros["aliquotas"])[]).map((chave) => (
            <EditorNumero
              key={chave}
              item={parametros.aliquotas[chave]}
              onValor={(valor) => alterarAliquota(chave, valor)}
              onStatus={(status) => alterarStatus(chave, status)}
            />
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Interpretações ligadas ou desligadas</h2>
        <label className="check-line">
          <input
            type="checkbox"
            checked={parametros.flags.aplicarReducaoNoAnoTeste}
            onChange={(evento) => {
              const copia = clonar(parametros);
              copia.flags.aplicarReducaoNoAnoTeste = evento.target.checked;
              setParametros(copia);
            }}
          />
          Aplicar a redução de 30% sobre as alíquotas-teste de 2026
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={parametros.flags.aplicarReducaoNoIbsTeste2027}
            onChange={(evento) => {
              const copia = clonar(parametros);
              copia.flags.aplicarReducaoNoIbsTeste2027 = evento.target.checked;
              setParametros(copia);
            }}
          />
          Aplicar a redução de 30% sobre o IBS de 0,1% em 2027 e 2028
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={parametros.flags.recolhimentoTeste2026Dispensado}
            onChange={(evento) => {
              const copia = clonar(parametros);
              copia.flags.recolhimentoTeste2026Dispensado = evento.target.checked;
              setParametros(copia);
            }}
          />
          Dispensar o recolhimento de 2026 quando as obrigações acessórias forem cumpridas
        </label>
      </section>

      <section className="card">
        <h2>Degraus da transição</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ano</th>
                <th>ISS restante (%)</th>
                <th>Fração do IBS pleno (%)</th>
                <th>Nota</th>
              </tr>
            </thead>
            <tbody>
              {parametros.transicao.map((fator, indice) => (
                <tr key={fator.ano}>
                  <td>{fator.ano}</td>
                  <td>
                    <input
                      type="number"
                      step="1"
                      value={Number((fator.iss * 100).toFixed(4))}
                      onChange={(evento) => {
                        const copia = clonar(parametros);
                        copia.transicao[indice].iss = Number(evento.target.value) / 100;
                        setParametros(copia);
                      }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="1"
                      value={fator.ibsFracao === null ? "" : Number((fator.ibsFracao * 100).toFixed(4))}
                      placeholder="teste"
                      onChange={(evento) => {
                        const copia = clonar(parametros);
                        const texto = evento.target.value;
                        copia.transicao[indice].ibsFracao = texto === "" ? null : Number(texto) / 100;
                        setParametros(copia);
                      }}
                    />
                  </td>
                  <td>{fator.nota}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Prazos</h2>
        <div className="stack">
          {parametros.eventos.map((evento, indice) => (
            <div key={evento.id} className="prazo-edit">
              <strong>{evento.titulo}</strong>
              <label>
                Início
                <input
                  type="date"
                  value={evento.inicio}
                  onChange={(input) => {
                    const copia = clonar(parametros);
                    copia.eventos[indice].inicio = input.target.value;
                    setParametros(copia);
                  }}
                />
              </label>
              <label>
                Fim
                <input
                  type="date"
                  value={evento.fim ?? ""}
                  onChange={(input) => {
                    const copia = clonar(parametros);
                    copia.eventos[indice].fim = input.target.value || undefined;
                    setParametros(copia);
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </section>
      <Disclaimer />
    </div>
  );
}

function EditorNumero({
  item,
  onValor,
  onStatus,
}: {
  item: ParametroNumero;
  onValor: (valor: string) => void;
  onStatus: (status: StatusParametro) => void;
}) {
  const exibido = item.unidade === "reais" ? String(item.valor) : String(Number((item.valor * 100).toFixed(6)));
  const [rascunho, setRascunho] = useState(exibido);
  useEffect(() => setRascunho(exibido), [exibido]);
  return (
    <div className="param-row" data-testid={item.id === "cbsReferencia2027" ? "parametro-cbs" : undefined}>
      <div>
        <strong>{item.rotulo}</strong>
        <p>{item.nota}</p>
        <Badge status={item.status} />
      </div>
      <label>
        {item.unidade === "reais" ? "R$" : item.unidade === "pontos" ? "pontos percentuais" : "%"}
        <input
          type="text"
          inputMode="decimal"
          value={rascunho}
          onFocus={(evento) => evento.target.select()}
          onChange={(evento) => {
            const texto = evento.target.value;
            setRascunho(texto);
            const numero = Number(texto.replace(",", "."));
            if (texto.trim() !== "" && Number.isFinite(numero)) onValor(texto.replace(",", "."));
          }}
        />
      </label>
      <label>
        Situação
        <select value={item.status} onChange={(evento) => onStatus(evento.target.value as StatusParametro)}>
          {STATUS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
