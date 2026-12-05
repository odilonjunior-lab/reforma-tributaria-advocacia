import type { ReactNode } from "react";
import { useApp } from "../shell/contexto";
import { ROTULO_STATUS } from "../domain/rotulos";

export function Cite({ id }: { id: string }) {
  const { parametros } = useApp();
  const citacao = parametros.citacoes.find((item) => item.id === id);
  if (!citacao) return null;
  if (!citacao.url) return <span className="cite">{citacao.rotulo}</span>;
  return (
    <a className="cite" href={citacao.url} target="_blank" rel="noreferrer">
      {citacao.rotulo}
    </a>
  );
}

export function Cites({ ids }: { ids: string[] }) {
  const unicos = [...new Set(ids)];
  return (
    <span className="cites">
      {unicos.map((id) => (
        <Cite key={id} id={id} />
      ))}
    </span>
  );
}

export function Disclaimer() {
  return (
    <p className="disclaimer">
      Ferramenta referencial para organizar preço, contrato e prazos. Não é parecer, consultoria ou opinião jurídica.
      As alíquotas são editáveis e a CBS de 2027 está provisória. Não substitui o{" "}
      <a href="https://calculadoras.oabsp.org.br/tributos" target="_blank" rel="noreferrer">
        Simulador Tributário da OAB/SP
      </a>{" "}
      nem o contador do escritório.
    </p>
  );
}

export function Badge({ status, children }: { status?: string; children?: ReactNode }) {
  const classe = status ? `badge badge-${status}` : "badge";
  return <span className={classe}>{children ?? (status ? ROTULO_STATUS[status] ?? status : null)}</span>;
}

export function PageHead({
  kicker,
  title,
  lede,
}: {
  kicker: string;
  title: string;
  lede: string;
}) {
  return (
    <header className="page-head">
      <p className="kicker">{kicker}</p>
      <h1>{title}</h1>
      <p className="lede">{lede}</p>
    </header>
  );
}
