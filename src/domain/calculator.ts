import { parametrosPadrao } from "../data/parametros";
import { destacarDocumento } from "../motor/destaque";
import { ANOS_TRANSICAO } from "./types";
import type {
  AnoTransicao,
  EfeitoCliente,
  EntradaCalculadora,
  FatorAnual,
  LinhaAno,
  Parametros,
  ReferenciaRegular,
  SaidaCalculo,
  TipoCliente,
} from "./types";

export interface HipoteseValor {
  preco: number;
  pis: number;
  cbsSimplificada: number;
  liquidoAtual: number;
  baseSeAbsorver: number;
  queda: number;
  precoParaPreservar: number;
  nota: string;
}

/** Conta publicada em Valor/UAI em 24/11/2026. Não é a fórmula legal do art. 347. */
export function hipoteseValorUai(preco = 30_000): HipoteseValor {
  const pis = 0.0365;
  const cbsSimplificada = 0.113 * 0.7;
  const liquidoAtual = preco * (1 - pis);
  const baseSeAbsorver = preco / (1 + cbsSimplificada);
  const queda = liquidoAtual - baseSeAbsorver;
  const precoParaPreservar = liquidoAtual * (1 + cbsSimplificada);
  return {
    preco,
    pis,
    cbsSimplificada,
    liquidoAtual,
    baseSeAbsorver,
    queda,
    precoParaPreservar,
    nota: "Hipótese de terceiro: CBS de 11,3% com redução de 30%, sem o redutor de 0,1 ponto do art. 347, sem IBS de teste e sem ISS. Serve de conferência, não de regra do protótipo.",
  };
}

export function calcularHonorarios(
  entrada: EntradaCalculadora,
  parametros: Parametros = parametrosPadrao,
): SaidaCalculo {
  const erro = validar(entrada, parametros);
  if (erro) return { ok: false, erro };

  const anos = ANOS_TRANSICAO.map((ano) => linhaDoAno(ano, entrada, parametros));
  const citacaoIds = [...new Set(anos.flatMap((ano) => ano.citacaoIds))];
  return {
    ok: true,
    versaoParametros: parametros.versao,
    consultadoEm: parametros.consultadoEm,
    anos,
    premissas: premissas(entrada),
    citacaoIds,
  };
}

function validar(entrada: EntradaCalculadora, parametros: Parametros): string | null {
  if (!Number.isFinite(entrada.valor) || entrada.valor <= 0) {
    return "Informe um valor maior que zero.";
  }
  if (entrada.creditosInsumos < 0 || entrada.creditosInsumos > 1) {
    return "O crédito de insumos precisa ficar entre 0% e 100%.";
  }
  if (entrada.issModo === "percentual" && (entrada.issAliquota < 0 || entrada.issAliquota >= 0.5)) {
    return "A alíquota de ISS precisa ficar entre 0% e menos de 50%.";
  }
  if (entrada.issModo === "fixo_uniprofissional" && entrada.issFixoMensal < 0) {
    return "O ISS fixo não pode ser negativo.";
  }
  const reducao = parametros.aliquotas.reducaoArt127.valor;
  if (reducao < 0 || reducao >= 1) return "A redução do art. 127 está fora do intervalo utilizável.";
  for (const ano of ANOS_TRANSICAO) {
    if (!parametros.transicao.some((item) => item.ano === ano)) {
      return `O ano ${ano} não está na tabela de transição.`;
    }
  }
  return null;
}

function linhaDoAno(ano: AnoTransicao, entrada: EntradaCalculadora, parametros: Parametros): LinhaAno {
  const fator = parametros.transicao.find((item) => item.ano === ano) as FatorAnual;
  const simplesPuro = entrada.regime === "simples_puro";
  const simples = simplesPuro || entrada.regime === "simples_hibrido";
  const pagaIssFora = !simples;
  const reducao = parametros.aliquotas.reducaoArt127.valor;
  const observacoes = [fator.nota];
  const tags: string[] = [];
  const citacaoIds = [...fator.citacaoIds];

  let cbsCheia = 0;
  let ibsCheia = 0;
  let cbsProvisoria = false;
  let ibsEstimada = false;

  if (fator.cbsModo === "teste") {
    cbsCheia = parametros.aliquotas.cbsTeste2026.valor;
    ibsCheia = parametros.aliquotas.ibsTeste2026.valor;
    citacaoIds.push(parametros.aliquotas.cbsTeste2026.citacaoId);
  } else if (fator.cbsModo === "referencia_menos_art347") {
    cbsCheia = parametros.aliquotas.cbsReferencia2027.valor - parametros.aliquotas.ajusteArt347.valor;
    ibsCheia = parametros.aliquotas.ibsTeste2027.valor;
    cbsProvisoria = parametros.aliquotas.cbsReferencia2027.status === "provisorio";
    citacaoIds.push("tcu-2933", "lc-214-347");
    observacoes.push("O IBS de teste é 0,05% estadual mais 0,05% municipal.");
  } else {
    cbsCheia = parametros.aliquotas.cbsReferencia2027.valor;
    ibsCheia = parametros.aliquotas.ibsPlenaEstimada.valor * (fator.ibsFracao ?? 1);
    cbsProvisoria = true;
    ibsEstimada = true;
    tags.push("projeção");
    citacaoIds.push("tcu-2933", "cgibs-14");
  }

  const aplicaReducaoCbs =
    entrada.reducaoArt127 && (fator.cbsModo !== "teste" || parametros.flags.aplicarReducaoNoAnoTeste);
  const aplicaReducaoIbs =
    entrada.reducaoArt127 &&
    (fator.ibsModo === "fracao_plena" ||
      (fator.ibsModo === "teste_2026" && parametros.flags.aplicarReducaoNoAnoTeste) ||
      (fator.ibsModo === "teste_2027" && parametros.flags.aplicarReducaoNoIbsTeste2027));

  if (aplicaReducaoCbs || aplicaReducaoIbs) citacaoIds.push("lc-214-127");

  let cbsEfetiva = aplicaReducaoCbs ? cbsCheia * (1 - reducao) : cbsCheia;
  let ibsEfetiva = aplicaReducaoIbs ? ibsCheia * (1 - reducao) : ibsCheia;

  if (simples && fator.cbsModo === "teste") {
    observacoes.push("O ano-teste de 2026 não se aplica ao Simples Nacional.");
    cbsCheia = 0;
    ibsCheia = 0;
    cbsEfetiva = 0;
    ibsEfetiva = 0;
  }

  const referenciaRateCbs = cbsEfetiva;
  const referenciaRateIbs = ibsEfetiva;
  let cbsCobrada = cbsEfetiva;
  let ibsCobrada = ibsEfetiva;

  if (
    fator.cbsModo === "teste" &&
    !simples &&
    parametros.flags.recolhimentoTeste2026Dispensado &&
    entrada.obrigacoesAcessorias2026
  ) {
    cbsCobrada = 0;
    ibsCobrada = 0;
    tags.push("recolhimento dispensado");
    observacoes.push(
      "O destaque de 2026 não entra no preço: o recolhimento fica dispensado quando as obrigações acessórias são cumpridas.",
    );
  }

  if (simplesPuro && fator.cbsModo !== "teste") {
    cbsCobrada = 0;
    ibsCobrada = 0;
    tags.push("simples puro");
    observacoes.push(
      "No Simples puro, IBS e CBS ficam no DAS e não são destacados por fora. A referência ao lado mostra o regime regular e não é o cálculo do DAS.",
    );
    citacaoIds.push("oab-sp-simulador");
  }

  if (entrada.regime === "simples_hibrido" && fator.cbsModo !== "teste") {
    tags.push("simples híbrido");
    observacoes.push(
      "No Simples híbrido, IBS e CBS saem pelo regime regular, fora do DAS. IR, CPP e o restante do DAS não entram nesta conta.",
    );
    citacaoIds.push("cgsn-194", "lc-214-127");
  }

  let pis = 0;
  if (ano === 2026 && !simples) {
    if (entrada.regime === "lucro_presumido") pis = parametros.aliquotas.pisCofinsPresumido.valor;
    if (entrada.regime === "lucro_real") pis = parametros.aliquotas.pisCofinsReal.valor;
    if (pis > 0) citacaoIds.push("pis-cofins");
  }
  if (ano >= 2027) citacaoIds.push("adct-126");

  let issRate = 0;
  let issFixo = 0;
  if (pagaIssFora) {
    if (entrada.issModo === "percentual") issRate = entrada.issAliquota * fator.iss;
    else issFixo = entrada.issFixoMensal * fator.iss;
    if (fator.iss === 0) observacoes.push("Neste ano o ISS está extinto no desenho da transição.");
    else if (fator.iss < 1) {
      observacoes.push(
        `O ISS deste ano fica em ${Math.round(fator.iss * 100)}% da alíquota ou do valor fixo informado.`,
      );
    }
    if (entrada.issModo === "fixo_uniprofissional") {
      citacaoIds.push("adct-transicao");
      observacoes.push("Não há regime de sociedade uniprofissional no IBS. O ISS fixo acompanha a redução do ISS e acaba em 2033.");
    }
  }

  const porDentro = issRate + pis;
  const porForaRate = cbsCobrada + ibsCobrada;
  let base = 0;
  if (entrada.modo === "preservar_liquido") {
    if (entrada.issModo === "fixo_uniprofissional" && pagaIssFora) {
      base = (entrada.valor + issFixo) / (1 - pis);
    } else {
      base = entrada.valor / (1 - porDentro);
    }
  } else {
    base = entrada.valor / (1 + porForaRate);
  }

  const valorIss = issRate > 0 ? base * issRate : issFixo;
  const valorPisCofins = base * pis;
  const valorCbs = base * cbsCobrada;
  const valorIbs = base * ibsCobrada;
  const porFora = valorCbs + valorIbs;
  const destaqueZeradoNoSimples = simplesPuro && fator.cbsModo !== "teste";
  const valorCbsDestacado = destaqueZeradoNoSimples ? 0 : base * cbsEfetiva;
  const valorIbsDestacado = destaqueZeradoNoSimples ? 0 : base * ibsEfetiva;
  const clientePaga = entrada.modo === "contrato_fechado" ? entrada.valor : base + porFora;
  const remessa = porFora * (1 - entrada.creditosInsumos);
  const liquidoEscritorio = clientePaga - valorIss - valorPisCofins - remessa;

  let referenciaRegular: ReferenciaRegular | null = null;
  if (simplesPuro && fator.cbsModo !== "teste") {
    const porForaReferencia = base * (referenciaRateCbs + referenciaRateIbs);
    referenciaRegular = {
      cbs: referenciaRateCbs,
      ibs: referenciaRateIbs,
      porFora: porForaReferencia,
      clientePaga: base + porForaReferencia,
    };
  }

  if (entrada.creditosInsumos > 0) {
    citacaoIds.push("lc-214-6");
    observacoes.push("O crédito de insumos reduz o que o escritório recolhe. Não reduz o destaque feito ao cliente.");
  }

  const partesIbs = repartirIbs(ano, destaqueZeradoNoSimples ? 0 : ibsEfetiva)
  const documentoFiscal = {
    ...destacarDocumento({
      ano,
      base,
      aliquotaCbs: destaqueZeradoNoSimples ? 0 : cbsEfetiva,
      aliquotaIbsUf: partesIbs.uf,
      aliquotaIbsMun: partesIbs.mun,
    }),
    nota: partesIbs.nota,
  }

  return {
    ano,
    cbsAliquotaCheia: cbsCheia,
    ibsAliquotaCheia: ibsCheia,
    cbsAliquotaEfetiva: destaqueZeradoNoSimples ? 0 : cbsEfetiva,
    ibsAliquotaEfetiva: destaqueZeradoNoSimples ? 0 : ibsEfetiva,
    cbsAliquotaCobrada: cbsCobrada,
    ibsAliquotaCobrada: ibsCobrada,
    issAliquotaEfetiva: issRate,
    issFixo,
    pisCofinsAliquota: pis,
    base,
    valorIss,
    valorPisCofins,
    valorCbsDestacado,
    valorIbsDestacado,
    valorCbs,
    valorIbs,
    porFora,
    clientePaga,
    liquidoEscritorio,
    remessa,
    efeitoCliente: efeitoCliente(entrada.cliente, entrada.regime, porFora, clientePaga, base),
    documentoFiscal,
    referenciaRegular,
    cbsProvisoria,
    ibsEstimada,
    tags,
    observacoes,
    citacaoIds: [...new Set(citacaoIds)],
  };
}

function repartirIbs(ano: number, ibs: number): { uf: number; mun: number; nota: string } {
  if (ano === 2026) {
    return {
      uf: ibs,
      mun: 0,
      nota: "Em 2026 a tabela da Receita põe o IBS de referência de 0,10% na UF e zero no município. A soma continua 0,10%.",
    }
  }
  if (ano === 2027 || ano === 2028) {
    return {
      uf: ibs / 2,
      mun: ibs / 2,
      nota: "Em 2027 e 2028 a Receita não publica alíquota de referência. O IBS de teste de 0,1% foi dividido meio a meio entre UF e município.",
    }
  }
  return {
    uf: ibs,
    mun: 0,
    nota: "De 2029 em diante o IBS estimado não tem partilha oficial na tabela da Receita. O documento lança a alíquota inteira na UF.",
  }
}

function efeitoCliente(
  cliente: TipoCliente,
  regime: EntradaCalculadora["regime"],
  porFora: number,
  clientePaga: number,
  base: number,
): EfeitoCliente {
  if (regime === "simples_puro") {
    return {
      fator: null,
      credito: 0,
      custo: null,
      nota: "No Simples puro o crédito do cliente é limitado ao que a lei do Simples permitir. Este protótipo não estima esse percentual.",
    };
  }
  if (porFora <= 0.000_000_1) {
    return {
      fator: 0,
      credito: 0,
      custo: clientePaga,
      nota: "Não há CBS nem IBS cobrado neste ano, então não há crédito a aproveitar sobre este contrato.",
    };
  }
  switch (cliente) {
    case "pf":
      return {
        fator: 0,
        credito: 0,
        custo: clientePaga,
        nota: "Pessoa física não se credita de CBS nem de IBS. O tributo por fora pesa no valor que ela paga.",
      };
    case "pj_lucro_real":
    case "pj_lucro_presumido":
    case "pj_simples_hibrido":
      return {
        fator: 1,
        credito: porFora,
        custo: base,
        nota: "Cliente no regime regular de IBS/CBS: o destaque é, em tese, crédito integral. A conta não trata de vedação, de saldo acumulado nem do momento do pagamento.",
      };
    case "pj_simples_puro":
      return {
        fator: null,
        credito: 0,
        custo: null,
        nota: "Cliente no Simples puro tem crédito limitado. O custo econômico não é quantificado aqui.",
      };
    case "administracao_publica":
      return {
        fator: 0,
        credito: 0,
        custo: clientePaga,
        nota: "A administração pública, em regra, não aproveita o destaque como um contribuinte do regime regular. Reequilíbrio de contrato administrativo: arts. 373 a 377 da LC 214/2025.",
      };
    default:
      return { fator: null, credito: 0, custo: null, nota: "Tipo de cliente sem regra de crédito neste protótipo." };
  }
}

function premissas(entrada: EntradaCalculadora): string[] {
  const linhas = [
    "Líquido do escritório é o caixa depois de ISS, de PIS/Cofins quando ainda existem, e do recolhimento de CBS/IBS já líquido do crédito de insumos informado.",
    "No preço novo, CBS e IBS entram por fora. No contrato fechado, o valor pactuado não sobe: o tributo por fora sai desse valor.",
    "Em contrato privado já firmado, destacar o tributo na nota não autoriza reajuste. Os arts. 373 a 377 da LC 214/2025 tratam de contrato administrativo.",
    "A folha não gera crédito (LC 214/2025, art. 6º). O crédito de insumos começa em zero.",
    "A conta não inclui IRPJ, CSLL, INSS, CPP nem DAS e não substitui o Simulador Tributário da OAB/SP.",
    "Sucumbência e reembolso de despesas seguem em discussão e ficam fora do número.",
    "Em 2027 e 2028 a fórmula é: alíquota de referência menos 0,1 ponto percentual e, se couber, redução de 30% sobre essa alíquota.",
    "Por padrão, a redução de 30% não se aplica às alíquotas-teste de 2026 nem ao IBS de 0,1% de 2027 e 2028.",
    "De 2029 a 2033 a CBS repete a referência de 2027 como projeção, e o IBS pleno é estimativa.",
    "O valor do documento fiscal sai do motor CBS/IBS, com o arredondamento da calculadora da Receita (alíquota com quatro casas, valor com duas, HALF_EVEN).",
  ];
  if (!entrada.reducaoArt127) {
    linhas.push("A redução de 30% está desligada nesta simulação. A alíquota usada é a cheia do período.");
  }
  if (entrada.regime === "simples_puro") {
    linhas.push("Simples puro: o DAS não é calculado. O por fora oficial fica em zero.");
  }
  if (entrada.regime === "simples_hibrido") {
    linhas.push("Simples híbrido: só o IBS/CBS por fora entra na conta.");
  }
  if (entrada.cliente !== "pf" && entrada.cliente !== "administracao_publica") {
    linhas.push(
      "A partir do 2º semestre de 2027 o split payment é gradual, facultativo e só B2B. Não há data de obrigatoriedade e ele não entra no valor.",
    );
  }
  return linhas;
}
