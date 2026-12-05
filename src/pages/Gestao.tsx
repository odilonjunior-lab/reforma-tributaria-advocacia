import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { PrazoProcessual } from "../adapters/tipos";
import { PageHead } from "../components/ui";
import { CLIENTES_DEMO, PROCESSOS_DEMO, clientePorId } from "../data/ficticio";
import { formatBRL, formatData } from "../domain/format";
import { ROTULO_CLIENTE } from "../domain/rotulos";
import { useApp } from "../shell/contexto";

export function Clientes() {
  return (
    <div className="stack">
      <PageHead
        kicker="Gestão fictícia"
        title="Clientes"
        lede="Seis fichas inventadas para percorrer o módulo. Documentos, cidades e processos não existem."
      />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Tipo</th>
              <th>Área</th>
              <th>Referência</th>
            </tr>
          </thead>
          <tbody>
            {CLIENTES_DEMO.map((cliente) => (
              <tr key={cliente.id}>
                <td>
                  <Link to={`/clientes/${cliente.id}`}>{cliente.nome}</Link>
                  <small>{cliente.documento}</small>
                </td>
                <td>{ROTULO_CLIENTE[cliente.tipo]}</td>
                <td>{cliente.area}</td>
                <td>{formatBRL(cliente.honorarioReferencia)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClienteDetalhe() {
  const { id } = useParams();
  const cliente = id ? clientePorId(id) : undefined;
  if (!cliente) {
    return (
      <div className="stack">
        <PageHead kicker="Gestão fictícia" title="Cliente não encontrado" lede="Essa ficha não faz parte da demonstração." />
        <Link to="/clientes">Voltar aos clientes</Link>
      </div>
    );
  }
  const processos = PROCESSOS_DEMO.filter((processo) => processo.clienteId === cliente.id);
  return (
    <div className="stack">
      <PageHead kicker="Ficha fictícia" title={cliente.nome} lede={cliente.nota} />
      <section className="card">
        <p>{ROTULO_CLIENTE[cliente.tipo]}</p>
        <p>{cliente.documento}</p>
        <p>
          {cliente.area} · {cliente.cidade}
        </p>
        <p>Honorário de referência na demonstração: {formatBRL(cliente.honorarioReferencia)}</p>
        <Link className="button" to={`/reforma/honorarios?cliente=${cliente.id}`}>
          Simular honorários deste cliente
        </Link>
      </section>
      <section className="card">
        <h2>Processos fictícios</h2>
        {processos.length === 0 ? <p>Nenhum processo inventado para esta ficha.</p> : null}
        <ul className="plain">
          {processos.map((processo) => (
            <li key={processo.id}>
              <strong>{processo.numero}</strong>
              <small>
                {processo.fase} · {processo.orgao}
              </small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function Processos() {
  return (
    <div className="stack">
      <PageHead
        kicker="Gestão fictícia"
        title="Processos"
        lede="Números no formato CNJ, todos marcados como fictícios. Não há dado de processo real."
      />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Número</th>
              <th>Cliente</th>
              <th>Fase</th>
              <th>Órgão</th>
            </tr>
          </thead>
          <tbody>
            {PROCESSOS_DEMO.map((processo) => {
              const cliente = clientePorId(processo.clienteId);
              return (
                <tr key={processo.id}>
                  <td>{processo.numero}</td>
                  <td>{cliente ? <Link to={`/clientes/${cliente.id}`}>{cliente.nome}</Link> : processo.clienteId}</td>
                  <td>{processo.fase}</td>
                  <td>{processo.orgao}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Prazos() {
  const { adapter } = useApp();
  const [prazos, setPrazos] = useState<PrazoProcessual[]>([]);
  useEffect(() => {
    void adapter.getPrazos().then(setPrazos);
  }, [adapter]);
  return (
    <div className="stack">
      <PageHead
        kicker="GET /prazos · mock"
        title="Prazos processuais"
        lede="Estes prazos vêm do adapter de gestão. O calendário da reforma tributária fica no módulo e não se mistura com o processo."
      />
      <ul className="timeline">
        {prazos.map((prazo) => (
          <li key={prazo.id}>
            <time>{formatData(prazo.data)}</time>
            <div>
              <strong>{prazo.descricao}</strong>
              <p>
                {prazo.cliente} · {prazo.processoNumero}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Propostas() {
  const { propostas } = useApp();
  return (
    <div className="stack">
      <PageHead
        kicker="POST /propostas · mock"
        title="Propostas de honorários"
        lede="A calculadora registra aqui pelo adapter mock. Nada é enviado para fora do navegador."
      />
      {propostas.length === 0 ? <p>Nenhuma proposta na demonstração.</p> : null}
      <div className="stack">
        {propostas.map((proposta) => (
          <article key={proposta.id} className="card" data-testid="proposta-item">
            <h2>{proposta.clienteNome}</h2>
            <p>
              {proposta.regime} · {proposta.clienteTipo} · {proposta.modo}
            </p>
            <p>{proposta.resumo}</p>
            <p>Valor informado: {formatBRL(proposta.valorInformado)}</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ano</th>
                    <th>Cliente paga</th>
                    <th>Por fora</th>
                    <th>Líquido</th>
                  </tr>
                </thead>
                <tbody>
                  {proposta.anos.map((ano) => (
                    <tr key={ano.ano}>
                      <td>{ano.ano}</td>
                      <td>{formatBRL(ano.clientePaga)}</td>
                      <td>{formatBRL(ano.porFora)}</td>
                      <td>{formatBRL(ano.liquido)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
