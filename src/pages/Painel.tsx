import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { REFERENCIA_ADVOCACIAOS } from "../adapters/referencia";
import type { EstadoEscritorio, PrazoProcessual } from "../adapters/tipos";
import { Disclaimer } from "../components/ui";
import { alertasAtivos, classificarEventos } from "../domain/calendario";
import { formatData } from "../domain/format";
import { useApp } from "../shell/contexto";

export function Painel() {
  const { adapter, parametros, lidos, propostas } = useApp();
  const [estado, setEstado] = useState<EstadoEscritorio | null>(null);
  const [prazos, setPrazos] = useState<PrazoProcessual[]>([]);
  const alertas = alertasAtivos(classificarEventos(parametros.eventos, new Date()), lidos).slice(0, 4);

  useEffect(() => {
    void adapter.getEstado().then(setEstado);
    void adapter.getPrazos().then(setPrazos);
  }, [adapter]);

  return (
    <div className="stack">
      <header className="page-head">
        <p className="kicker">AdvocaciaOS + módulo</p>
        <h1>{estado?.nome ?? "Carregando a demonstração"}</h1>
        <p className="lede">
          {estado
            ? `${estado.responsavel} · ${estado.oab} · ${estado.cidade}. ${estado.aviso}`
            : "O painel lê o adapter mock de estado, prazos e propostas."}
        </p>
      </header>

      <section className="grid-3">
        <Link className="card link-card" to="/reforma">
          <span>1</span>
          <h2>Diagnóstico</h2>
          <p>Perfil, carteira, art. 127 e prazos que cabem neste escritório. Cerca de cinco minutos.</p>
        </Link>
        <Link className="card link-card" to="/reforma/honorarios">
          <span>2</span>
          <h2>Honorários por fora</h2>
          <p>Preço ano a ano, de 2026 a 2033, por tipo de cliente. CBS de 2027 marcada como provisória.</p>
        </Link>
        <Link className="card link-card" to="/reforma/contratos">
          <span>3</span>
          <h2>Cláusula e revisor</h2>
          <p>Minutas de mensal, êxito e longo prazo, e uma leitura da cláusula de tributos.</p>
        </Link>
      </section>

      <section className="split">
        <article className="card">
          <h2>Alertas da transição</h2>
          {alertas.length === 0 ? <p>Nenhum alerta aberto nesta data.</p> : null}
          <ul className="plain">
            {alertas.map((alerta) => (
              <li key={alerta.id}>
                <strong>{formatData(alerta.inicio)}</strong> {alerta.titulo}
              </li>
            ))}
          </ul>
          <Link to="/reforma/calendario">Abrir o calendário</Link>
        </article>
        <article className="card">
          <h2>Prazos processuais fictícios</h2>
          <ul className="plain">
            {prazos.map((prazo) => (
              <li key={prazo.id}>
                <strong>{formatData(prazo.data)}</strong> {prazo.descricao}
                <small>{prazo.cliente}</small>
              </li>
            ))}
          </ul>
          <Link to="/prazos">Ver na gestão</Link>
        </article>
      </section>

      <section className="card">
        <h2>Integração prevista com o AdvocaciaOS</h2>
        <p>
          O módulo fala com a gestão por um adapter. Nesta demonstração o adapter é mock. A referência abaixo não é
          chamada e não há token no projeto. Propostas nesta sessão: {propostas.length}.
        </p>
        <p className="mono">{REFERENCIA_ADVOCACIAOS.baseUrl}</p>
        <ul className="plain">
          {REFERENCIA_ADVOCACIAOS.endpoints.map((endpoint) => (
            <li key={endpoint.caminho}>
              <strong>
                {endpoint.metodo} {endpoint.caminho}
              </strong>
              <small>{endpoint.uso}</small>
            </li>
          ))}
        </ul>
        <p className="mono">{REFERENCIA_ADVOCACIAOS.autenticacao}</p>
      </section>
      <Disclaimer />
    </div>
  );
}
