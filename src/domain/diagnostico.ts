import type { EventoTransicao, RegimeEscritorio } from "./types";
import { classificarEventos, type EventoClassificado } from "./calendario";

export interface RespostasDiagnostico {
  forma: "pf" | "sociedade_unipessoal" | "sociedade";
  porte: "solo" | "ate5" | "ate20" | "mais20";
  regime: RegimeEscritorio;
  areas: string[];
  percentualPf: number;
  percentualPj: number;
  percentualPublico: number;
  sociosHabilitados: boolean;
  semSocioPj: boolean;
  naoParticipaDeOutra: boolean;
  semAtividadeDiversa: boolean;
  servicosFimPelosSocios: boolean;
  servicoVinculadoHabilitacao: boolean;
  temCnpjTecnico: boolean;
  opcaoHibrido: "puro" | "hibrido" | "nao_decidiu" | "nao_se_aplica";
  issModo: "percentual" | "fixo_uniprofissional";
  temClausula: boolean;
  temExito: boolean;
  temLongoPrazo: boolean;
  temMensalista: boolean;
  temContratoAdministrativo: boolean;
}

export interface PontoImpacto {
  id: string;
  titulo: string;
  gravidade: "alta" | "media" | "info";
  texto: string;
  citacaoIds: string[];
}

export interface DiagnosticoResultado {
  titulo: string;
  reducao: "provavel" | "em_risco" | "nao_aplicada_no_simples_puro";
  reducaoTexto: string;
  requisitosFalhos: string[];
  pontos: PontoImpacto[];
  passos: EventoClassificado[];
  observacoes: string[];
}

const REQUISITOS: { chave: keyof RespostasDiagnostico; texto: string }[] = [
  { chave: "sociosHabilitados", texto: "sócios habilitados e fiscalizados pelo conselho" },
  { chave: "semSocioPj", texto: "nenhum sócio pessoa jurídica" },
  { chave: "naoParticipaDeOutra", texto: "a sociedade não é sócia de outra pessoa jurídica" },
  { chave: "semAtividadeDiversa", texto: "não exerce atividade diversa da advocacia" },
  { chave: "servicosFimPelosSocios", texto: "serviços-fim prestados diretamente pelos sócios" },
];

export function avaliarDiagnostico(
  respostas: RespostasDiagnostico,
  eventos: EventoTransicao[],
  hoje: Date,
): DiagnosticoResultado {
  const requisitosFalhos =
    respostas.forma === "pf"
      ? []
      : REQUISITOS.filter((item) => respostas[item.chave] !== true).map((item) => item.texto);

  let reducao: DiagnosticoResultado["reducao"];
  let reducaoTexto: string;
  if (respostas.regime === "simples_puro" && respostas.opcaoHibrido === "puro") {
    reducao = "nao_aplicada_no_simples_puro";
    reducaoTexto =
      "No Simples puro, IBS e CBS ficam dentro do DAS e o protótipo não destaca a redução de 30% no preço por fora. A redução volta a importar se o escritório optar pelo híbrido.";
  } else if (respostas.forma === "pf") {
    if (respostas.servicoVinculadoHabilitacao) {
      reducao = "provavel";
      reducaoTexto =
        "Para a pessoa física, a redução de 30% depende de o serviço estar vinculado à habilitação profissional. Na resposta, esse vínculo foi marcado.";
    } else {
      reducao = "em_risco";
      reducaoTexto =
        "A redução de 30% da pessoa física fica em risco quando o serviço não está vinculado à habilitação. Confira o art. 127 antes de usar a alíquota reduzida na calculadora.";
    }
  } else if (requisitosFalhos.length === 0) {
    reducao = "provavel";
    reducaoTexto =
      "As cinco respostas da sociedade foram positivas. A redução de 30% é plausível, desde que a situação real coincida com o que foi marcado. Natureza jurídica, união de profissões da lista e forma de distribuição de lucros não impedem o benefício.";
  } else {
    reducao = "em_risco";
    reducaoTexto =
      "A sociedade só tem a redução de 30% se cumprir os cinco requisitos ao mesmo tempo. Há resposta negativa ou em branco. Holding como sócia, participação em outra empresa ou atividade diversa são os pontos mais citados nas análises.";
  }

  const pontos: PontoImpacto[] = [
    {
      id: "preco",
      titulo: "Preço do honorário por fora",
      gravidade: "alta",
      texto:
        "A conta útil para o escritório é quanto o cliente paga em cada ano para o escritório conservar um líquido, e quanto desse valor o cliente consegue creditar. A calculadora faz essa leitura de 2026 a 2033. Ela não compara regimes como o simulador da OAB/SP.",
      citacaoIds: ["lc-214-347", "lc-214-127", "oab-sp-simulador"],
    },
    {
      id: "cbs-provisoria",
      titulo: "A CBS de 2027 ainda é provisória",
      gravidade: "alta",
      texto:
        "O número usado é a referência do TCU, 11,3468% (11,3%). O Senado pode fixar outro valor. Quando a resolução sair, troque o parâmetro. Sem resolução, permanece o TCU.",
      citacaoIds: ["tcu-2933", "senado-cae"],
    },
  ];

  if (!respostas.temClausula) {
    pontos.push({
      id: "clausula",
      titulo: "Contratos sem cláusula de tributo",
      gravidade: "alta",
      texto:
        "Mensalista, êxito e contrato longo são os que mais atravessam a transição. Sem dizer que o preço é líquido e que CBS/IBS saem por fora, o escritório pode acabar absorvendo o tributo. O revisor aponta frases de “tributos inclusos” e o uso indevido dos arts. 373 a 377.",
      citacaoIds: ["lc-214-373", "adct-transicao"],
    });
  }

  if (respostas.regime === "simples_puro" || respostas.regime === "simples_hibrido") {
    pontos.push({
      id: "simples",
      titulo: "Simples puro ou híbrido",
      gravidade: "alta",
      texto:
        respostas.opcaoHibrido === "nao_decidiu"
          ? "A opção ainda não está fechada. O cancelamento da escolha feita para o 1º semestre de 2027 vai até 20/12/2026. A janela seguinte é de 1º a 31/03/2027. Carteira de pessoa física tende a conversar melhor com o puro; carteira de pessoa jurídica no regime regular pode conversar com o híbrido, que dá crédito integral ao cliente e é mais trabalhoso. Este protótipo não calcula o DAS."
          : "A escolha entre puro e híbrido muda o destaque na nota e o crédito do cliente pessoa jurídica. O puro mantém IBS/CBS no DAS, com crédito limitado. O híbrido tira IBS/CBS do DAS. A comparação de carga continua no simulador da OAB/SP.",
      citacaoIds: ["cgsn-194", "oab-sp-simulador", "lc-214-127"],
    });
  }

  if (respostas.forma === "pf" && !respostas.temCnpjTecnico) {
    pontos.push({
      id: "cnpj",
      titulo: "CNPJ técnico da pessoa física",
      gravidade: "alta",
      texto:
        "O coletor foi aberto em 30/11/2026. A partir de 2027, quem atua como pessoa física contribuinte, com habitualidade, precisa do CNPJ da pessoa física. O nanoempreendedor é dispensado. Vale decidir se a atuação continua como PF ou passa a uma sociedade unipessoal.",
      citacaoIds: ["cnpj-pf"],
    });
  }

  if (reducao === "em_risco") {
    pontos.push({
      id: "art-127",
      titulo: "Redução de 30% em risco",
      gravidade: "alta",
      texto: `Requisitos sem confirmação: ${requisitosFalhos.join("; ") || "vínculo do serviço com a habilitação"}. O alcance do concurso de auxiliares ainda não tem regulamento específico nestes parâmetros.`,
      citacaoIds: ["lc-214-127"],
    });
  }

  if (respostas.percentualPf >= 50) {
    pontos.push({
      id: "carteira-pf",
      titulo: "Carteira com muitas pessoas físicas",
      gravidade: "media",
      texto:
        "Pessoa física não se credita de CBS nem de IBS. Se o escritório conservar o líquido, o valor pago pelo cliente sobe. Isso pesa mais em família, criminal e previdenciário do que em carteira societária.",
      citacaoIds: ["lc-214"],
    });
  }

  if (respostas.percentualPj >= 30) {
    pontos.push({
      id: "carteira-pj",
      titulo: "Clientes pessoa jurídica e crédito",
      gravidade: "media",
      texto:
        "PJ no lucro real, no presumido ou no Simples híbrido, em tese, credita o destaque integral. PJ no Simples puro tem crédito limitado, que este protótipo não estima. O split payment do 2º semestre de 2027 é facultativo, gradual e só B2B.",
      citacaoIds: ["lc-214", "lc-214-6"],
    });
  }

  if (respostas.issModo === "fixo_uniprofissional") {
    pontos.push({
      id: "iss-fixo",
      titulo: "ISS fixo de sociedade uniprofissional",
      gravidade: "media",
      texto:
        "Esse regime não existe no IBS. O ISS cai em degraus de 2029 a 2032 e acaba em 2033. A diferença maior de carga, para quem hoje paga valor fixo por profissional, aparece depois de 2029.",
      citacaoIds: ["adct-transicao"],
    });
  }

  if (respostas.temExito || respostas.temLongoPrazo || respostas.temMensalista) {
    pontos.push({
      id: "formatos",
      titulo: "Formatos que atravessam vários anos",
      gravidade: "media",
      texto: [
        respostas.temMensalista ? "Há mensalistas." : "",
        respostas.temLongoPrazo ? "Há contrato de longo prazo." : "",
        respostas.temExito ? "Há honorários de êxito. A sucumbência segue em discussão e não deve ser tratada como isenção." : "",
      ]
        .filter(Boolean)
        .join(" "),
      citacaoIds: ["adct-transicao", "sucumbencia"],
    });
  }

  if (respostas.temContratoAdministrativo) {
    pontos.push({
      id: "administrativo",
      titulo: "Contrato administrativo",
      gravidade: "info",
      texto:
        "O reequilíbrio dos arts. 373 a 377 é próprio do contrato administrativo. Não misture essa regra com o contrato privado de honorários do escritório.",
      citacaoIds: ["lc-214-373"],
    });
  }

  if (!respostas.areas.includes("tributario")) {
    pontos.push({
      id: "nao-tributarista",
      titulo: "Uso por quem não é tributarista",
      gravidade: "info",
      texto:
        "O módulo organiza o preço, a cláusula e os prazos do próprio escritório. Orientar o cliente sobre a reforma é ato da advocacia de quem assina. Este protótipo não produz peça de captação nem promete resultado.",
      citacaoIds: ["lc-227"],
    });
  }

  pontos.push({
    id: "debates",
    titulo: "Pontos ainda sem pacificação",
    gravidade: "info",
    texto:
      "Sucumbência, reembolso de despesas, alcance dos auxiliares no art. 127 e um eventual recolhimento de CBS por estimativa não entram como número. Há também pedido político de adiamento de 2027 para 2028. A data está no ADCT e só mudaria por emenda constitucional. Enquanto isso, o calendário legal permanece.",
    citacaoIds: ["sucumbencia", "reembolso", "adct-transicao", "ato-9"],
  });

  const perfis = perfisDaResposta(respostas);
  const classificados = classificarEventos(eventos, hoje);
  const passos = classificados.filter((evento) => {
    const combina = evento.perfis.some((perfil) => perfis.has(perfil));
    if (!combina) return false;
    if (evento.estado === "proximo" || evento.estado === "em_curso") return evento.gravidade !== "info" || evento.estado === "em_curso";
    if (evento.estado === "passado" && evento.dias >= -21 && evento.gravidade !== "info") return true;
    return false;
  });

  const soma = respostas.percentualPf + respostas.percentualPj + respostas.percentualPublico;
  const observacoes = [
    "Leitura referencial a partir das respostas. Não é opinião jurídica.",
    soma === 100 ? "A carteira informada soma 100%." : `A carteira informada soma ${soma}%, não 100%. Os percentuais foram usados mesmo assim.`,
  ];

  return {
    titulo: "Leitura do escritório na transição",
    reducao,
    reducaoTexto,
    requisitosFalhos,
    pontos,
    passos,
    observacoes,
  };
}

function perfisDaResposta(respostas: RespostasDiagnostico): Set<string> {
  const perfis = new Set<string>(["todos"]);
  if (respostas.forma === "pf" || respostas.regime === "pf_autonoma") perfis.add("pf");
  if (respostas.forma !== "pf") perfis.add("sociedade");
  if (respostas.regime === "simples_puro" || respostas.regime === "simples_hibrido") perfis.add("simples");
  if (respostas.regime === "lucro_presumido") perfis.add("presumido");
  if (respostas.regime === "lucro_real") perfis.add("real");
  if (respostas.issModo === "fixo_uniprofissional") perfis.add("iss_fixo");
  if (respostas.percentualPj >= 30 || respostas.percentualPublico >= 20) perfis.add("b2b");
  return perfis;
}

export const RESPOSTAS_INICIAIS: RespostasDiagnostico = {
  forma: "sociedade",
  porte: "ate5",
  regime: "lucro_presumido",
  areas: [],
  percentualPf: 50,
  percentualPj: 40,
  percentualPublico: 10,
  sociosHabilitados: true,
  semSocioPj: true,
  naoParticipaDeOutra: true,
  semAtividadeDiversa: true,
  servicosFimPelosSocios: true,
  servicoVinculadoHabilitacao: true,
  temCnpjTecnico: false,
  opcaoHibrido: "nao_se_aplica",
  issModo: "percentual",
  temClausula: false,
  temExito: false,
  temLongoPrazo: false,
  temMensalista: true,
  temContratoAdministrativo: false,
};
