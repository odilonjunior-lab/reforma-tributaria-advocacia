import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge, Cites, Disclaimer, PageHead } from "../components/ui";
import { clientePorId } from "../data/ficticio";
import { calcularHonorarios } from "../domain/calculator";
import { formatBRL, formatPct } from "../domain/format";
import { ROTULO_CLIENTE, ROTULO_MODO, ROTULO_REGIME } from "../domain/rotulos";
import type { EntradaCalculadora, LinhaAno, RegimeEscritorio, TipoCliente } from "../domain/types";
import { useApp } from "../shell/contexto";

const CLIENTES = Object.keys(ROTULO_CLIENTE) as TipoCliente[];
const REGIMES = Object.keys(ROTULO_REGIME) as RegimeEscritorio[];

export function Honorarios() {
  const { parametros, adapter, recarregarPropostas } = useApp();
  const [busca] = useSearchParams();
  const [entrada, setEntrada] = useState<EntradaCalculadora>(() => entradaInicial(busca));
  const [nome, setNome] = useState("Cliente fictício");
  const [anoAberto, setAnoAberto] = useState(2027);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const id = busca.get("cliente");
    if (!id) return;
    const cliente = clientePorId(id);
    if (!cliente) return;
    setNome(cliente.nome);
    setEntrada((atual) => ({
      ...atual,
      cliente: cliente.tipo,
      valor: cliente.honorarioReferencia,
    }));
  }, [busca]);

  useEffect(() => {
    const regime = busca.get("regime");
    const reducao = busca.get("reducao");
    const iss = busca.get("iss");
    if (!regime && !reducao && !iss) return;
    setEntrada((atual) => ({
      ...atual,
      regime: regime && regime in ROTULO_REGIME ? (regime as RegimeEscritorio) : atual.regime,
      reducaoArt127: reducao === null ? atual.reducaoArt127 : reducao === "1",
      issModo: iss === "fixo_uniprofissional" ? "fixo_uniprofissional" : atual.issModo,
    }));
  }, [busca]);

  const saida = useMemo(() => calcularHonorarios(entrada, parametros), [entrada, parametros]);
  const linha = saida.ok ? saida.anos.find((item) => item.ano === anoAberto) ?? saida.anos[1] : null;

  const comparacao = useMemo(() => {
    if (!saida.ok || !linha) return [];
    return CLIENTES.map((cliente) => {
      const conta = calcularHonorarios({ ...entrada, cliente }, parametros);
      const item = conta.ok ? conta.anos.find((ano) => ano.ano === linha.ano) : undefined;
      return { cliente, item };
    });
  }, [entrada, linha, parametros, saida.ok]);

  async function registrar() {
    if (!saida.ok || !linha) return;
    await adapter.criarProposta({
      clienteNome: nome,
      clienteTipo: ROTULO_CLIENTE[entrada.cliente],
      regime: ROTULO_REGIME[entrada.regime],
      modo: ROTULO_MODO[entrada.modo],
      valorInformado: entrada.valor,
      resumo: `Simulação ${parametros.versao} para ${ROTULO_CLIENTE[entrada.cliente]}. CBS de 2027 provisória.`,
      anos: saida.anos.map((item) => ({
        ano: item.ano,
        clientePaga: item.clientePaga,
        liquido: item.liquidoEscritorio,
        porFora: item.porFora,
      })),
    });
    await recarregarPropostas();
    setAviso("Proposta registrada no adapter mock. Ela aparece em Propostas e não sai do navegador.");
  }

  return (
    <div className="stack">
      <PageHead
        kicker={`Parâmetros ${parametros.versao}`}
        title="Calculadora de honorários por fora"
        lede="Informe o líquido que o escritório quer conservar, ou o preço de um contrato que não pode aumentar. A tabela mostra 2026 a 2033. A comparação de regimes do Simples continua no simulador da OAB/SP."
      />
      <section className="card form-grid">
        <label className="field">
          <span>Modo</span>
          <select
            value={entrada.modo}
            onChange={(evento) => setEntrada({ ...entrada, modo: evento.target.value as EntradaCalculadora["modo"] })}
          >
            <option value="preservar_liquido">Preço novo — preservar o líquido</option>
            <option value="contrato_fechado">Contrato fechado — o preço não aumenta</option>
          </select>
        </label>
        <label className="field">
          <span>{entrada.modo === "preservar_liquido" ? "Líquido desejado (R$)" : "Preço pactuado (R$)"}</span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={entrada.valor}
            onChange={(evento) => setEntrada({ ...entrada, valor: Number(evento.target.value) })}
          />
        </label>
        <label className="field">
          <span>Regime do escritório</span>
          <select
            value={entrada.regime}
            onChange={(evento) => setEntrada({ ...entrada, regime: evento.target.value as RegimeEscritorio })}
          >
            {REGIMES.map((regime) => (
              <option key={regime} value={regime}>
                {ROTULO_REGIME[regime]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Tipo de cliente</span>
          <select
            value={entrada.cliente}
            onChange={(evento) => setEntrada({ ...entrada, cliente: evento.target.value as TipoCliente })}
          >
            {CLIENTES.map((cliente) => (
              <option key={cliente} value={cliente}>
                {ROTULO_CLIENTE[cliente]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>ISS</span>
          <select
            value={entrada.issModo}
            onChange={(evento) => setEntrada({ ...entrada, issModo: evento.target.value as EntradaCalculadora["issModo"] })}
          >
            <option value="percentual">Percentual do município</option>
            <option value="fixo_uniprofissional">Fixo uniprofissional neste contrato</option>
          </select>
        </label>
        {entrada.issModo === "percentual" ? (
          <label className="field">
            <span>Alíquota municipal de ISS (%)</span>
            <input
              type="number"
              min={0}
              max={5}
              step="0.01"
              value={Number((entrada.issAliquota * 100).toFixed(4))}
              onChange={(evento) => setEntrada({ ...entrada, issAliquota: Number(evento.target.value) / 100 })}
            />
          </label>
        ) : (
          <label className="field">
            <span>ISS fixo atribuído a este contrato (R$)</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={entrada.issFixoMensal}
              onChange={(evento) => setEntrada({ ...entrada, issFixoMensal: Number(evento.target.value) })}
            />
          </label>
        )}
        <label className="field">
          <span>Crédito de insumos sobre CBS/IBS (%)</span>
          <input
            type="number"
            min={0}
            max={100}
            step="1"
            value={Math.round(entrada.creditosInsumos * 100)}
            onChange={(evento) => setEntrada({ ...entrada, creditosInsumos: Number(evento.target.value) / 100 })}
          />
        </label>
        <label className="field">
          <span>Nome na proposta fictícia</span>
          <input value={nome} onChange={(evento) => setNome(evento.target.value)} />
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={entrada.reducaoArt127}
            onChange={(evento) => setEntrada({ ...entrada, reducaoArt127: evento.target.checked })}
          />
          Aplicar a redução de 30% do art. 127
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={entrada.obrigacoesAcessorias2026}
            onChange={(evento) => setEntrada({ ...entrada, obrigacoesAcessorias2026: evento.target.checked })}
          />
          Em 2026 as obrigações acessórias serão cumpridas
        </label>
      </section>

      {!saida.ok ? <p className="erro">{saida.erro}</p> : null}

      {saida.ok && linha ? (
        <>
          <section className="card resultado-hero" data-testid="resultado-cliente-paga">
            <div className="row-between">
              <h2>{linha.ano}</h2>
              <span>
                {linha.cbsProvisoria ? <Badge status="provisorio" /> : null}{" "}
                {linha.ibsEstimada ? <Badge status="estimativa" /> : null}
              </span>
            </div>
            <p className="numero">{formatBRL(linha.clientePaga)}</p>
            <p>Valor pago pelo cliente neste ano. Líquido do escritório: {formatBRL(linha.liquidoEscritorio)}.</p>
            <dl className="metrics">
              <div>
                <dt>Base do serviço</dt>
                <dd>{formatBRL(linha.base)}</dd>
              </div>
              <div>
                <dt>CBS</dt>
                <dd>{formatPct(linha.cbsAliquotaCobrada)}</dd>
              </div>
              <div>
                <dt>IBS</dt>
                <dd>{formatPct(linha.ibsAliquotaCobrada)}</dd>
              </div>
              <div>
                <dt>Por fora</dt>
                <dd>{formatBRL(linha.porFora)}</dd>
              </div>
              <div>
                <dt>Custo econômico do cliente</dt>
                <dd>{linha.efeitoCliente.custo === null ? "não quantificado" : formatBRL(linha.efeitoCliente.custo)}</dd>
              </div>
            </dl>
            <p>{linha.efeitoCliente.nota}</p>
            <p>
              No documento fiscal, com o arredondamento da calculadora da Receita ({linha.documentoFiscal.cClassTrib},{" "}
              {linha.documentoFiscal.artigo}): CBS {formatBRL(Number(linha.documentoFiscal.vCBS))} e IBS{" "}
              {formatBRL(Number(linha.documentoFiscal.vIBS))}. {linha.documentoFiscal.nota}
            </p>
            {linha.referenciaRegular ? (
              <p>
                Referência de regime regular, que não é o DAS: por fora de {formatBRL(linha.referenciaRegular.porFora)} e
                cliente pagaria {formatBRL(linha.referenciaRegular.clientePaga)}.
              </p>
            ) : null}
            <Cites ids={linha.citacaoIds} />
            <div className="row-actions">
              <button type="button" className="button" onClick={() => void registrar()}>
                Registrar proposta na demonstração
              </button>
              <Link to="/propostas">Abrir propostas</Link>
            </div>
            {aviso ? <p data-testid="proposta-aviso">{aviso}</p> : null}
          </section>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ano</th>
                  <th>CBS</th>
                  <th>IBS</th>
                  <th>ISS</th>
                  <th>PIS/Cofins</th>
                  <th>Cliente paga</th>
                  <th>Por fora</th>
                  <th>Líquido</th>
                </tr>
              </thead>
              <tbody>
                {saida.anos.map((item) => (
                  <Linha key={item.ano} item={item} aberta={item.ano === linha.ano} onOpen={() => setAnoAberto(item.ano)} />
                ))}
              </tbody>
            </table>
          </div>

          <section className="card">
            <h2>O mesmo líquido, por tipo de cliente, em {linha.ano}</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Paga</th>
                    <th>Crédito</th>
                    <th>Custo econômico</th>
                  </tr>
                </thead>
                <tbody>
                  {comparacao.map((coluna) => (
                    <tr key={coluna.cliente}>
                      <td>{ROTULO_CLIENTE[coluna.cliente]}</td>
                      <td>{coluna.item ? formatBRL(coluna.item.clientePaga) : "—"}</td>
                      <td>
                        {coluna.item?.efeitoCliente.fator === null
                          ? "não estimado"
                          : formatBRL(coluna.item?.efeitoCliente.credito ?? 0)}
                      </td>
                      <td>
                        {coluna.item?.efeitoCliente.custo === null || coluna.item?.efeitoCliente.custo === undefined
                          ? "não quantificado"
                          : formatBRL(coluna.item.efeitoCliente.custo)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Premissas desta conta</h2>
            <ul>
              {saida.premissas.map((premissa) => (
                <li key={premissa}>{premissa}</li>
              ))}
            </ul>
            <p className="note">
              Uma simulação publicada em 24/11/2026 usou 11,3% vezes 70%, sem o art. 347 e sem ISS. Este protótipo segue a
              ordem legal: referência menos 0,1 ponto e, depois, a redução sobre a alíquota.
            </p>
          </section>
        </>
      ) : null}
      <Disclaimer />
    </div>
  );
}

function Linha({ item, aberta, onOpen }: { item: LinhaAno; aberta: boolean; onOpen: () => void }) {
  return (
    <tr className={aberta ? "aberta" : ""} onClick={onOpen}>
      <td>
        {item.ano} {item.cbsProvisoria ? <Badge status="provisorio" /> : null}
      </td>
      <td>{formatPct(item.cbsAliquotaEfetiva)}</td>
      <td>{formatPct(item.ibsAliquotaEfetiva)}</td>
      <td>{item.issFixo > 0 ? formatBRL(item.issFixo) : formatPct(item.issAliquotaEfetiva)}</td>
      <td>{formatPct(item.pisCofinsAliquota)}</td>
      <td>{formatBRL(item.clientePaga)}</td>
      <td>{formatBRL(item.porFora)}</td>
      <td>{formatBRL(item.liquidoEscritorio)}</td>
    </tr>
  );
}

function entradaInicial(busca: URLSearchParams): EntradaCalculadora {
  const cliente = busca.get("cliente");
  const ficha = cliente ? clientePorId(cliente) : undefined;
  return {
    modo: "preservar_liquido",
    valor: ficha?.honorarioReferencia ?? 10000,
    regime: "lucro_presumido",
    cliente: ficha?.tipo ?? "pf",
    reducaoArt127: true,
    issModo: "percentual",
    issAliquota: 0.05,
    issFixoMensal: 0,
    creditosInsumos: 0,
    obrigacoesAcessorias2026: true,
  };
}
