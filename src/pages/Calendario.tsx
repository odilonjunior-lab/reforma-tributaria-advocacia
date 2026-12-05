import { useMemo, useState } from "react";
import { Badge, Cites, Disclaimer, PageHead } from "../components/ui";
import { alertasAtivos, classificarEventos, type EstadoEvento } from "../domain/calendario";
import { formatData } from "../domain/format";
import { ROTULO_STATUS } from "../domain/rotulos";
import { useApp } from "../shell/contexto";

const FILTROS = [
  { id: "todos", rotulo: "Todos" },
  { id: "pf", rotulo: "Pessoa física" },
  { id: "simples", rotulo: "Simples" },
  { id: "sociedade", rotulo: "Sociedade" },
  { id: "iss_fixo", rotulo: "ISS fixo" },
  { id: "b2b", rotulo: "B2B" },
];

const ESTADO: Record<EstadoEvento, string> = {
  passado: "Passado",
  em_curso: "Em curso",
  proximo: "Próximo",
  futuro: "Mais adiante",
};

export function Calendario() {
  const { parametros, lidos, marcarLido } = useApp();
  const [filtro, setFiltro] = useState("todos");
  const eventos = useMemo(() => classificarEventos(parametros.eventos, new Date()), [parametros.eventos]);
  const visiveis = eventos.filter((evento) => filtro === "todos" || evento.perfis.includes(filtro) || evento.perfis.includes("todos"));
  const abertos = alertasAtivos(eventos, lidos);

  return (
    <div className="stack">
      <PageHead
        kicker="Alertas no próprio aplicativo"
        title="Calendário da transição"
        lede="Prazos legais e estimados, sem e-mail, sem mensagem paga e sem integração externa. Há pedido de adiamento de 2027 para 2028. A data está no ADCT e, enquanto não houver emenda, o calendário abaixo permanece."
      />
      <p>
        {abertos.length === 0
          ? "Nenhum alerta por ler."
          : `${abertos.length} alerta${abertos.length > 1 ? "s" : ""} por ler nesta data.`}
      </p>
      <div className="filters">
        {FILTROS.map((item) => (
          <button key={item.id} type="button" className={filtro === item.id ? "button" : "button ghost"} onClick={() => setFiltro(item.id)}>
            {item.rotulo}
          </button>
        ))}
      </div>
      <ol className="timeline">
        {visiveis.map((evento) => (
          <li key={evento.id} className={`estado-${evento.estado}`}>
            <time>
              {formatData(evento.inicio)}
              {evento.fim ? ` a ${formatData(evento.fim)}` : ""}
            </time>
            <div className="card">
              <div className="row-between">
                <h2>{evento.titulo}</h2>
                <span>
                  <Badge status={evento.status}>{ROTULO_STATUS[evento.status]}</Badge>{" "}
                  <Badge>{ESTADO[evento.estado]}</Badge>
                </span>
              </div>
              <p>{evento.descricao}</p>
              <Cites ids={evento.citacaoIds} />
              {abertos.some((item) => item.id === evento.id) ? (
                <button type="button" className="button ghost" onClick={() => marcarLido(evento.id)}>
                  Marcar como lido
                </button>
              ) : lidos.includes(evento.id) ? (
                <small>Lido nesta demonstração.</small>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <section className="card">
        <h2>NFS-e com IBS e CBS</h2>
        <p>
          O cronograma de obrigatoriedade varia por atividade e por município. Este calendário não inventa uma data única.
          Confira o emissor usado pelo escritório e o ato conjunto da Receita e do CGIBS.
        </p>
        <Cites ids={["ato-7", "ato-9"]} />
      </section>
      <Disclaimer />
    </div>
  );
}
