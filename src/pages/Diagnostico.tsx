import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Badge, Cites, Disclaimer, PageHead } from "../components/ui";
import { AREAS_ATUACAO, ROTULO_REGIME } from "../domain/rotulos";
import {
  avaliarDiagnostico,
  RESPOSTAS_INICIAIS,
  type DiagnosticoResultado,
  type RespostasDiagnostico,
} from "../domain/diagnostico";
import { formatData } from "../domain/format";
import type { RegimeEscritorio } from "../domain/types";
import { useApp } from "../shell/contexto";

const PASSOS = ["Atuação", "Regime", "Carteira", "Art. 127", "Contratos", "Leitura"];

const EXEMPLO: RespostasDiagnostico = {
  ...RESPOSTAS_INICIAIS,
  areas: ["civel", "familia", "empresarial"],
  percentualPf: 55,
  percentualPj: 40,
  percentualPublico: 5,
  temClausula: false,
  temExito: true,
  temLongoPrazo: true,
  temMensalista: true,
};

export function Diagnostico() {
  const { parametros, salvarDiagnostico, resultado: resultadoSalvo } = useApp();
  const [passo, setPasso] = useState(0);
  const [respostas, setRespostas] = useState<RespostasDiagnostico>(RESPOSTAS_INICIAIS);
  const [resultado, setResultado] = useState<DiagnosticoResultado | null>(resultadoSalvo);

  function patch(parcial: Partial<RespostasDiagnostico>) {
    setRespostas((atual) => ({ ...atual, ...parcial }));
  }

  function concluir(base: RespostasDiagnostico) {
    const saida = avaliarDiagnostico(base, parametros.eventos, new Date());
    setResultado(saida);
    salvarDiagnostico(base, saida);
    setPasso(5);
  }

  return (
    <div className="stack">
      <PageHead
        kicker="Cerca de cinco minutos"
        title="Diagnóstico do escritório"
        lede="Responda o perfil, a carteira e o art. 127. A leitura devolve os pontos que cabem neste caso e os prazos da transição, com a norma ao lado."
      />
      <ol className="stepper">
        {PASSOS.map((nome, indice) => (
          <li key={nome} className={indice === passo ? "atual" : indice < passo ? "feito" : ""}>
            {nome}
          </li>
        ))}
      </ol>

      {passo === 0 ? (
        <section className="card form-grid">
          <Campo legenda="Forma de atuação">
            <select value={respostas.forma} onChange={(evento) => patch({ forma: evento.target.value as RespostasDiagnostico["forma"] })}>
              <option value="pf">Pessoa física autônoma</option>
              <option value="sociedade_unipessoal">Sociedade unipessoal</option>
              <option value="sociedade">Sociedade com mais de um sócio</option>
            </select>
          </Campo>
          <Campo legenda="Porte">
            <select value={respostas.porte} onChange={(evento) => patch({ porte: evento.target.value as RespostasDiagnostico["porte"] })}>
              <option value="solo">Uma pessoa</option>
              <option value="ate5">Até 5 advogados</option>
              <option value="ate20">De 6 a 20</option>
              <option value="mais20">Mais de 20</option>
            </select>
          </Campo>
          <fieldset>
            <legend>Áreas em que o escritório atua</legend>
            <div className="checks">
              {AREAS_ATUACAO.map((area) => (
                <label key={area.id}>
                  <input
                    type="checkbox"
                    checked={respostas.areas.includes(area.id)}
                    onChange={(evento) => {
                      const areas = evento.target.checked
                        ? [...respostas.areas, area.id]
                        : respostas.areas.filter((item) => item !== area.id);
                      patch({ areas });
                    }}
                  />
                  {area.rotulo}
                </label>
              ))}
            </div>
          </fieldset>
        </section>
      ) : null}

      {passo === 1 ? (
        <section className="card form-grid">
          <Campo legenda="Regime atual">
            <select
              value={respostas.regime}
              onChange={(evento) => {
                const regime = evento.target.value as RegimeEscritorio;
                patch({
                  regime,
                  opcaoHibrido: regime === "simples_puro" || regime === "simples_hibrido" ? "nao_decidiu" : "nao_se_aplica",
                });
              }}
            >
              {Object.entries(ROTULO_REGIME).map(([id, rotulo]) => (
                <option key={id} value={id}>
                  {rotulo}
                </option>
              ))}
            </select>
          </Campo>
          {respostas.regime === "simples_puro" || respostas.regime === "simples_hibrido" ? (
            <Campo legenda="Opção de IBS/CBS para 2027">
              <select
                value={respostas.opcaoHibrido}
                onChange={(evento) => patch({ opcaoHibrido: evento.target.value as RespostasDiagnostico["opcaoHibrido"] })}
              >
                <option value="nao_decidiu">Ainda não decidimos</option>
                <option value="puro">Simples puro</option>
                <option value="hibrido">Simples híbrido</option>
              </select>
            </Campo>
          ) : null}
          <Campo legenda="ISS hoje">
            <select
              value={respostas.issModo}
              onChange={(evento) => patch({ issModo: evento.target.value as RespostasDiagnostico["issModo"] })}
            >
              <option value="percentual">Alíquota percentual do município</option>
              <option value="fixo_uniprofissional">Valor fixo de sociedade uniprofissional</option>
            </select>
          </Campo>
          {respostas.forma === "pf" ? (
            <label className="check-line">
              <input
                type="checkbox"
                checked={respostas.temCnpjTecnico}
                onChange={(evento) => patch({ temCnpjTecnico: evento.target.checked })}
              />
              Já temos o CNPJ da pessoa física
            </label>
          ) : null}
        </section>
      ) : null}

      {passo === 2 ? (
        <section className="card form-grid">
          <Campo legenda={`Carteira pessoa física: ${respostas.percentualPf}%`}>
            <input
              type="range"
              min={0}
              max={100}
              value={respostas.percentualPf}
              onChange={(evento) => patch({ percentualPf: Number(evento.target.value) })}
            />
          </Campo>
          <Campo legenda={`Carteira pessoa jurídica: ${respostas.percentualPj}%`}>
            <input
              type="range"
              min={0}
              max={100}
              value={respostas.percentualPj}
              onChange={(evento) => patch({ percentualPj: Number(evento.target.value) })}
            />
          </Campo>
          <Campo legenda={`Administração pública: ${respostas.percentualPublico}%`}>
            <input
              type="range"
              min={0}
              max={100}
              value={respostas.percentualPublico}
              onChange={(evento) => patch({ percentualPublico: Number(evento.target.value) })}
            />
          </Campo>
          <p>A soma não precisa fechar 100%. A leitura avisa quando não fecha.</p>
        </section>
      ) : null}

      {passo === 3 ? (
        <section className="card">
          {respostas.forma === "pf" ? (
            <label className="check-line">
              <input
                type="checkbox"
                checked={respostas.servicoVinculadoHabilitacao}
                onChange={(evento) => patch({ servicoVinculadoHabilitacao: evento.target.checked })}
              />
              O serviço está vinculado à habilitação profissional
            </label>
          ) : (
            <div className="checks">
              <Check texto="Sócios são pessoas físicas habilitadas e fiscalizadas pelo conselho" marcado={respostas.sociosHabilitados} onChange={(valor) => patch({ sociosHabilitados: valor })} />
              <Check texto="Não há sócio pessoa jurídica" marcado={respostas.semSocioPj} onChange={(valor) => patch({ semSocioPj: valor })} />
              <Check texto="A sociedade não participa de outra pessoa jurídica" marcado={respostas.naoParticipaDeOutra} onChange={(valor) => patch({ naoParticipaDeOutra: valor })} />
              <Check texto="Não exerce atividade diversa da advocacia" marcado={respostas.semAtividadeDiversa} onChange={(valor) => patch({ semAtividadeDiversa: valor })} />
              <Check texto="Os serviços-fim são prestados diretamente pelos sócios, com auxiliares se for o caso" marcado={respostas.servicosFimPelosSocios} onChange={(valor) => patch({ servicosFimPelosSocios: valor })} />
            </div>
          )}
          <p className="note">
            Base: <Cites ids={["lc-214-127"]} />. Os cinco itens da sociedade são cumulativos.
          </p>
        </section>
      ) : null}

      {passo === 4 ? (
        <section className="card checks">
          <Check texto="Os contratos de honorários já têm cláusula sobre tributos da reforma" marcado={respostas.temClausula} onChange={(valor) => patch({ temClausula: valor })} />
          <Check texto="Há honorários mensais" marcado={respostas.temMensalista} onChange={(valor) => patch({ temMensalista: valor })} />
          <Check texto="Há contrato de longo prazo" marcado={respostas.temLongoPrazo} onChange={(valor) => patch({ temLongoPrazo: valor })} />
          <Check texto="Há honorários de êxito" marcado={respostas.temExito} onChange={(valor) => patch({ temExito: valor })} />
          <Check texto="Há contrato administrativo" marcado={respostas.temContratoAdministrativo} onChange={(valor) => patch({ temContratoAdministrativo: valor })} />
        </section>
      ) : null}

      {passo === 5 && resultado ? (
        <Resultado leitura={resultado} respostas={respostas} />
      ) : null}

      <div className="row-actions">
        {passo > 0 && passo < 5 ? (
          <button type="button" className="button ghost" onClick={() => setPasso((atual) => atual - 1)}>
            Voltar
          </button>
        ) : null}
        {passo < 4 ? (
          <button type="button" className="button" onClick={() => setPasso((atual) => atual + 1)}>
            Continuar
          </button>
        ) : null}
        {passo === 4 ? (
          <button type="button" className="button" onClick={() => concluir(respostas)}>
            Ver a leitura
          </button>
        ) : null}
        <button
          type="button"
          className="button ghost"
          onClick={() => {
            setRespostas(EXEMPLO);
            concluir(EXEMPLO);
          }}
        >
          Preencher com o escritório fictício
        </button>
      </div>
      <Disclaimer />
    </div>
  );
}

function Resultado({ leitura, respostas }: { leitura: DiagnosticoResultado; respostas: RespostasDiagnostico }) {
  const reducaoLigada = leitura.reducao === "provavel" ? "1" : "0";
  return (
    <div className="stack" data-testid="diagnostico-resultado">
      <section className="card resultado-hero">
        <Badge status={leitura.reducao === "provavel" ? "vigente" : leitura.reducao === "em_risco" ? "provisorio" : "estimativa"}>
          {leitura.reducao === "provavel"
            ? "Redução de 30% plausível"
            : leitura.reducao === "em_risco"
              ? "Redução de 30% em risco"
              : "Redução fora do preço por fora"}
        </Badge>
        <h2>{leitura.titulo}</h2>
        <p>{leitura.reducaoTexto}</p>
        <p>{leitura.observacoes.join(" ")}</p>
        <Link className="button" to={`/reforma/honorarios?regime=${respostas.regime}&reducao=${reducaoLigada}&iss=${respostas.issModo}`}>
          Levar este perfil para a calculadora
        </Link>
      </section>
      <div className="grid-2">
        {leitura.pontos.map((ponto) => (
          <article key={ponto.id} className="card">
            <Badge status={ponto.gravidade === "alta" ? "provisorio" : ponto.gravidade === "media" ? "estimativa" : "vigente"}>
              {ponto.gravidade}
            </Badge>
            <h2>{ponto.titulo}</h2>
            <p>{ponto.texto}</p>
            <Cites ids={ponto.citacaoIds} />
          </article>
        ))}
      </div>
      <section className="card">
        <h2>Próximos passos neste calendário</h2>
        <ul className="plain">
          {leitura.passos.map((passo) => (
            <li key={passo.id}>
              <strong>{formatData(passo.inicio)}</strong> {passo.titulo}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Campo({ legenda, children }: { legenda: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{legenda}</span>
      {children}
    </label>
  );
}

function Check({
  texto,
  marcado,
  onChange,
}: {
  texto: string;
  marcado: boolean;
  onChange: (valor: boolean) => void;
}) {
  return (
    <label className="check-line">
      <input type="checkbox" checked={marcado} onChange={(evento) => onChange(evento.target.checked)} />
      {texto}
    </label>
  );
}
