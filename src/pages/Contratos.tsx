import { useMemo, useState } from "react";
import { Cites, Disclaimer, PageHead } from "../components/ui";
import { ESCRITORIO_DEMO } from "../data/ficticio";
import { EXEMPLO_PROBLEMATICO, MINUTAS, preencherMinuta } from "../data/clausulas";
import { revisarContrato, type TipoMinuta } from "../domain/revisor";

export function Contratos() {
  const [tipo, setTipo] = useState<TipoMinuta>("mensal");
  const [clientePf, setClientePf] = useState(true);
  const [texto, setTexto] = useState(MINUTAS[0]?.texto ?? "");
  const [copiado, setCopiado] = useState("");
  const revisao = useMemo(() => revisarContrato(texto, { tipo, clientePf }), [texto, tipo, clientePf]);

  async function copiar(conteudo: string, id: string) {
    const preenchido = preencherMinuta(conteudo, {
      escritorio: ESCRITORIO_DEMO.nome,
      cliente: "Cliente fictício",
      valor: "R$ 8.000,00",
      vigencia: "2027",
    });
    setTexto(preenchido);
    try {
      await navigator.clipboard.writeText(preenchido);
      setCopiado(id);
    } catch {
      setCopiado("");
    }
  }

  return (
    <div className="stack">
      <PageHead
        kicker="Minuta referencial"
        title="Cláusula de honorários"
        lede="Três modelos para adaptar e um revisor que procura ausência de cláusula, preço com tributo incluso e uso indevido do reequilíbrio administrativo. Ausência de alerta não é aprovação do contrato."
      />
      <div className="split">
        <section className="stack">
          {MINUTAS.map((minuta) => (
            <article key={minuta.id} className="card">
              <h2>{minuta.titulo}</h2>
              <p>{minuta.uso}</p>
              <button type="button" className="button" onClick={() => void copiar(minuta.texto, minuta.id)}>
                Usar esta minuta
              </button>
              {copiado === minuta.id ? <small>Texto copiado, se o navegador permitiu.</small> : null}
            </article>
          ))}
          <button
            type="button"
            className="button ghost"
            onClick={() => {
              setTexto(EXEMPLO_PROBLEMATICO);
              setTipo("mensal");
              setClientePf(true);
            }}
          >
            Carregar exemplo com problemas
          </button>
        </section>
        <section className="card">
          <div className="form-grid">
            <label className="field">
              <span>Tipo da minuta</span>
              <select value={tipo} onChange={(evento) => setTipo(evento.target.value as TipoMinuta)}>
                <option value="mensal">Mensal</option>
                <option value="exito">Êxito</option>
                <option value="longo_prazo">Longo prazo</option>
                <option value="administrativo">Administrativo</option>
                <option value="generico">Genérico</option>
              </select>
            </label>
            <label className="check-line">
              <input type="checkbox" checked={clientePf} onChange={(evento) => setClientePf(evento.target.checked)} />
              O cliente da minuta é pessoa física
            </label>
          </div>
          <textarea value={texto} onChange={(evento) => setTexto(evento.target.value)} rows={16} aria-label="Texto do contrato" />
        </section>
      </div>

      <section className="card" data-testid="revisao">
        <h2>
          {revisao.resumo.altas} altas · {revisao.resumo.medias} médias · {revisao.resumo.atencoes} atenções
        </h2>
        {revisao.achados.length === 0 ? (
          <p>Nenhum ponto crítico nas regras deste revisor. Isso não aprova a minuta.</p>
        ) : null}
        <div className="stack">
          {revisao.achados.map((achado) => (
            <article key={achado.id} className={`achado achado-${achado.severidade}`} data-testid="achado">
              <strong>{achado.titulo}</strong>
              <p>{achado.detalhe}</p>
              {achado.trecho ? <blockquote>{achado.trecho}</blockquote> : null}
              <p>{achado.sugestao}</p>
              <Cites ids={achado.citacaoIds} />
            </article>
          ))}
        </div>
        {revisao.sinais.length > 0 ? (
          <ul>
            {revisao.sinais.map((sinal) => (
              <li key={sinal}>{sinal}</li>
            ))}
          </ul>
        ) : null}
      </section>
      <Disclaimer />
    </div>
  );
}
