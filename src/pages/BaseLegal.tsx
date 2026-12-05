import { Cites, Disclaimer, PageHead } from "../components/ui";
import { useApp } from "../shell/contexto";

export function BaseLegal() {
  const { parametros } = useApp();
  return (
    <div className="stack">
      <PageHead
        kicker={`Consulta de ${parametros.consultadoEm}`}
        title="Base legal dos números"
        lede="Cada alíquota e cada prazo do protótipo aponta para uma norma ou para a estimativa que o originou. O texto da lei não é reproduzido aqui: o link abre a fonte."
      />
      <div className="stack">
        {parametros.citacoes.map((citacao) => (
          <article key={citacao.id} className="card">
            <h2>{citacao.rotulo}</h2>
            <p>{citacao.norma}</p>
            <p>{citacao.nota}</p>
            <Cites ids={[citacao.id]} />
          </article>
        ))}
      </div>
      <Disclaimer />
    </div>
  );
}
