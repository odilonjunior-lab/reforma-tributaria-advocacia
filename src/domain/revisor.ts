export type Severidade = "alta" | "media" | "atencao";
export type TipoMinuta = "mensal" | "exito" | "longo_prazo" | "administrativo" | "generico";

export interface ContextoRevisao {
  tipo: TipoMinuta;
  clientePf: boolean;
}

export interface Achado {
  id: string;
  severidade: Severidade;
  titulo: string;
  detalhe: string;
  trecho?: string;
  sugestao: string;
  citacaoIds: string[];
}

export interface RevisaoContrato {
  achados: Achado[];
  sinais: string[];
  resumo: { altas: number; medias: number; atencoes: number };
}

const ORDEM: Record<Severidade, number> = { alta: 0, media: 1, atencao: 2 };

export function revisarContrato(texto: string, contexto: ContextoRevisao): RevisaoContrato {
  const original = texto ?? "";
  const n = normalizar(original);
  const achados: Achado[] = [];
  const sinais: string[] = [];

  if (original.trim().length === 0) {
    achados.push(
      achado(
        "vazio",
        "alta",
        "Não há texto para revisar",
        "Cole a cláusula de honorários ou o contrato inteiro.",
        "Use uma minuta referencial e adapte ao caso, com revisão do advogado responsável.",
        ["lc-214-373"],
      ),
    );
    return fechar(achados, sinais);
  }

  if (original.trim().length < 40) {
    achados.push(
      achado(
        "curto",
        "media",
        "Texto curto demais para uma leitura útil",
        "Uma cláusula de preço costuma dizer se o valor é líquido e como o tributo aparece na nota.",
        "Inclua o tratamento de CBS, IBS e da transição, ou cole o trecho completo.",
        ["lc-214"],
      ),
    );
  }

  const mencionaTributo = /cbs|ibs|\btribut|\bimposto|pis|cofins|\biss\b/.test(n);
  if (!mencionaTributo) {
    achados.push(
      achado(
        "sem-clausula",
        "alta",
        "Contrato sem cláusula tributária",
        "O texto não menciona tributo, CBS, IBS, ISS, PIS ou Cofins.",
        "Diga se o preço é líquido de CBS/IBS e se o destaque será feito por fora, às alíquotas vigentes.",
        ["lc-214", "adct-transicao"],
        trechoDe(original, /honor[aá]ri|pre[cç]o|valor/i),
      ),
    );
  }

  const inclusos = /tributos?\s+inclus|ja\s+inclu|por\s+dentro|nada\s+mais\s+sendo\s+devido|inclus[oa]s?\s+todos?\s+os\s+tributos|impostos?\s+inclus/.test(
    n,
  );
  if (inclusos) {
    achados.push(
      achado(
        "tributos-inclusos",
        "alta",
        "Preço tratado como bruto, com tributos inclusos",
        "A partir de 2027, CBS e IBS são tributos por fora. Uma frase de “tributos inclusos” pode fazer o escritório absorver a diferença, porque o destaque na nota não reajusta contrato privado.",
        "Separe o valor do serviço, líquido de CBS e IBS, do destaque por fora às alíquotas vigentes.",
        ["lc-214-347", "lc-214-373"],
        trechoDe(original, /inclus|por dentro|nada mais/i),
      ),
    );
  }

  const mencionaReequilibrio = /373|reequilibrio/.test(n);
  const negaReequilibrio = /nao se aplica|nao autoriza|nao cabe|reservad[oa] a contrato administrativo|somente (?:a |para )?contrato administrativo|apenas (?:a |para )?contrato administrativo/.test(
    n,
  );
  if (contexto.tipo !== "administrativo" && mencionaReequilibrio && !negaReequilibrio) {
    achados.push(
      achado(
        "reequilibrio-privado",
        "alta",
        "Reequilíbrio de contrato administrativo usado em contrato privado",
        "Os arts. 373 a 377 da LC 214/2025 tratam de contrato administrativo. Eles não autorizam reajustar honorários de contrato privado já firmado.",
        "Se o contrato for privado, retire a aplicação desses artigos. Se for administrativo, classifique a minuta como administrativa e descreva o pedido de reequilíbrio à parte.",
        ["lc-214-373"],
        trechoDe(original, /373|reequil[ií]brio/i),
      ),
    );
  }
  if (contexto.tipo === "administrativo" && !mencionaReequilibrio) {
    achados.push(
      achado(
        "administrativo-sem-base",
        "media",
        "Contrato administrativo sem menção ao reequilíbrio legal",
        "A LC 214/2025 trata do reequilíbrio de contratos administrativos nos arts. 373 a 377. A ausência da menção não impede o direito, mas a minuta fica omissa.",
        "Registre que o reequilíbrio, se couber, segue esses artigos e o contrato administrativo específico.",
        ["lc-214-373"],
      ),
    );
  }
  if (negaReequilibrio && contexto.tipo !== "administrativo") {
    sinais.push("A minuta distingue contrato privado do reequilíbrio administrativo.");
  }

  if (/sucumb/.test(n) && /nao incide(?!ncia)|nao sofre|isent[oa]s?|fora do campo|imunes?/.test(n)) {
    achados.push(
      achado(
        "sucumbencia-certa",
        "atencao",
        "Sucumbência afirmada como se a incidência estivesse resolvida",
        "A incidência de IBS/CBS sobre honorários sucumbenciais segue em discussão. Afirmar isenção na minuta pode criar expectativa indevida.",
        "Diga que o ponto não está pacificado e que o destaque, se a lei o exigir, seguirá a legislação vigente.",
        ["sucumbencia"],
        trechoDe(original, /sucumb/i),
      ),
    );
  }
  if (/sucumb/.test(n) && /em discussao|nao pacif|sem afirmar/.test(n)) {
    sinais.push("A sucumbência é tratada como tema em discussão.");
  }

  if (/reembolso|despesas?\s+process/.test(n) && /nao incide(?!ncia)|sem tributo|nao integra a base/.test(n)) {
    achados.push(
      achado(
        "reembolso-certo",
        "atencao",
        "Reembolso tratado como certeza de não incidência",
        "O enquadramento do reembolso de despesas da advocacia ainda é debatido.",
        "Separe o reembolso do honorário e registre que o tratamento tributário segue a legislação vigente, sem afirmar exclusão.",
        ["reembolso"],
        trechoDe(original, /reembolso|despesa/i),
      ),
    );
  }

  const continuo = contexto.tipo === "mensal" || contexto.tipo === "longo_prazo" || contexto.tipo === "exito";
  const temTransicao = /transic|aliquota vigente|por fora|destacad/.test(n);
  if (continuo && !temTransicao) {
    achados.push(
      achado(
        "sem-transicao",
        "media",
        "Contrato contínuo ou de êxito sem regra para a transição",
        "Entre 2026 e 2033 as alíquotas mudam de ano em ano. Sem uma frase sobre alíquota vigente, o preço pode ficar preso a uma leitura de tributo incluso.",
        "Preveja que CBS e IBS serão destacados por fora, às alíquotas do momento do fato gerador, sem alterar o líquido pactuado.",
        ["adct-transicao", "lc-214-347"],
      ),
    );
  }
  if (/por fora/.test(n) && /liquido de cbs|liquido de ibs|liquido de cbs e ibs/.test(n)) {
    sinais.push("O preço está descrito como líquido, com tributo por fora.");
  }

  if (contexto.tipo === "exito" && !/base de calculo/.test(n)) {
    achados.push(
      achado(
        "exito-sem-base",
        "media",
        "Honorários de êxito sem base de cálculo do tributo",
        "No êxito, o valor pode nascer só no final do processo. A minuta precisa dizer sobre qual valor o tributo será destacado, se for devido.",
        "Indique que a base é o valor do serviço efetivamente pago, quando devido, segundo a legislação vigente.",
        ["lc-214", "sucumbencia"],
      ),
    );
  }

  if (
    contexto.clientePf &&
    /credito (integral|de ibs|de cbs|do tributo|do imposto)/.test(n) &&
    !/nao se credita|nao aproveita|nao tem credito/.test(n)
  ) {
    achados.push(
      achado(
        "credito-pf",
        "media",
        "Crédito de IBS/CBS prometido a pessoa física",
        "Pessoa física não se credita desses tributos. A frase pode ser lida como vantagem que o cliente não tem.",
        "Diga que, para pessoa física, o destaque por fora não gera crédito.",
        ["lc-214"],
        trechoDe(original, /cr[eé]dito/i),
      ),
    );
  }

  if (/desconto de 30|repasse da reducao|reducao de 30%.{0,40}(preco|cliente|contratante)/.test(n)) {
    achados.push(
      achado(
        "reducao-como-desconto",
        "media",
        "Redução do art. 127 tratada como desconto ao cliente",
        "A redução de 30% é da alíquota do prestador que cumpre os requisitos. Não é um desconto contratual prometido ao cliente.",
        "Não converta o art. 127 em abatimento de preço. O preço líquido e o destaque por fora já organizam a conta.",
        ["lc-214-127"],
      ),
    );
  }

  if (/aliquotas vigentes/.test(n)) sinais.push("A minuta acompanha a alíquota vigente, sem congelar o percentual.");

  return fechar(achados, sinais);
}

function achado(
  id: string,
  severidade: Severidade,
  titulo: string,
  detalhe: string,
  sugestao: string,
  citacaoIds: string[],
  trecho?: string,
): Achado {
  return { id, severidade, titulo, detalhe, sugestao, citacaoIds, trecho };
}

function fechar(achados: Achado[], sinais: string[]): RevisaoContrato {
  const unicos = [...new Map(achados.map((item) => [item.id, item])).values()].sort(
    (a, b) => ORDEM[a.severidade] - ORDEM[b.severidade],
  );
  return {
    achados: unicos,
    sinais,
    resumo: {
      altas: unicos.filter((item) => item.severidade === "alta").length,
      medias: unicos.filter((item) => item.severidade === "media").length,
      atencoes: unicos.filter((item) => item.severidade === "atencao").length,
    },
  };
}

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function trechoDe(original: string, regex: RegExp): string | undefined {
  const match = regex.exec(original);
  if (!match || match.index === undefined) return undefined;
  const inicio = Math.max(0, match.index - 50);
  const fim = Math.min(original.length, match.index + match[0].length + 90);
  const fatia = original.slice(inicio, fim).replace(/\s+/g, " ").trim();
  return fatia.length > 0 ? fatia : undefined;
}
