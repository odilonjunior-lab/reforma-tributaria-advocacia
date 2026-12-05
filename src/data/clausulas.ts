export interface Minuta {
  id: string;
  titulo: string;
  uso: string;
  tipo: "mensal" | "exito" | "longo_prazo";
  texto: string;
}

const CABECALHO = `MINUTA REFERENCIAL
Adaptar ao caso. Não é contrato pronto para assinatura e não substitui a revisão do advogado responsável.
Escritório: {{ESCRITORIO}}
Cliente: {{CLIENTE}}
Valor do serviço, líquido de CBS e IBS: {{VALOR}}
Vigência ou marco: {{VIGENCIA}}

`;

export const MINUTAS: Minuta[] = [
  {
    id: "mensal",
    titulo: "Honorários mensais",
    uso: "Contrato de prestação continuada, com valor fixo por mês.",
    tipo: "mensal",
    texto: `${CABECALHO}CLÁUSULA DE HONORÁRIOS E TRIBUTOS
1. O valor mensal do serviço é líquido de CBS e de IBS. Esses tributos, quando devidos, serão destacados por fora na nota fiscal de serviço, às alíquotas vigentes na data do fato gerador.
2. A variação das alíquotas durante a transição de 2026 a 2033 altera o destaque, não o valor líquido pactuado nesta cláusula.
3. ISS, quando devido por fora do regime do Simples, integra a formação do preço segundo a alíquota municipal informada pelo escritório. PIS e Cofins deixam de ser cobrados com a CBS, em 1º de janeiro de 2027.
4. Este é um contrato privado. Destacar o tributo na nota não é reajuste do líquido. O reequilíbrio dos arts. 373 a 377 da Lei Complementar 214/2025 não se aplica aqui: fica reservado a contrato administrativo.
5. Se o cliente for pessoa física, o destaque por fora não gera crédito de CBS ou IBS. Se for pessoa jurídica no regime regular, o crédito depende da legislação e da apuração do próprio cliente.
6. Despesas e reembolsos são lançados em separado dos honorários. O tratamento tributário do reembolso segue em discussão e será o da legislação vigente, sem afirmação de exclusão.
7. A redução de alíquota prevista para a advocacia, se o escritório a ela fizer jus, não é desconto prometido ao cliente.`,
  },
  {
    id: "exito",
    titulo: "Honorários de êxito",
    uso: "Parcela condicionada ao resultado, além de eventual valor fixo.",
    tipo: "exito",
    texto: `${CABECALHO}CLÁUSULA DE ÊXITO E TRIBUTOS
1. Os honorários de êxito correspondem ao percentual indicado na proposta, calculado sobre a base econômica descrita no contrato. A base de cálculo do tributo, se devido, é o valor do serviço efetivamente pago pelo cliente, e não um valor estimado no início da causa.
2. CBS e IBS, quando devidos, serão destacados por fora, às alíquotas vigentes na data do recebimento. O percentual de êxito é líquido desses tributos.
3. Honorários sucumbenciais, se fixados em favor dos advogados, são tema cujo tratamento no IBS e na CBS segue em discussão. Esta minuta não afirma incidência nem exclusão. Se a lei exigir destaque, ele seguirá a legislação vigente e não altera o percentual pactuado com o cliente.
4. O contrato é privado. Não se aplica o reequilíbrio dos arts. 373 a 377 da Lei Complementar 214/2025, reservado a contrato administrativo.
5. Pessoa física não se credita do tributo destacado por fora.`,
  },
  {
    id: "longo",
    titulo: "Contrato de longo prazo",
    uso: "Acompanhamento por mais de um ano, atravessando a transição.",
    tipo: "longo_prazo",
    texto: `${CABECALHO}CLÁUSULA DE LONGO PRAZO E TRANSIÇÃO
1. O valor do serviço é líquido de CBS e de IBS durante toda a vigência.
2. A cada período de faturamento, o escritório destaca por fora a CBS e o IBS devidos, às alíquotas vigentes. A transição constitucional de 2026 a 2033, inclusive a redução do ISS e a extinção de PIS e Cofins, não modifica o líquido pactuado.
3. CBS e IBS não compõem o valor líquido. O destaque é sempre por fora, às alíquotas vigentes.
4. Por ser contrato privado, não se autoriza reajuste pela só majoração do tributo, nem se aplica o reequilíbrio dos arts. 373 a 377 da Lei Complementar 214/2025, que fica reservado a contrato administrativo.
5. Reembolsos de despesas não se confundem com honorários. Seu tratamento tributário permanece o da legislação vigente, em tema ainda em discussão.
6. Se o cliente for pessoa jurídica do regime regular, o aproveitamento do crédito é ônus e direito do cliente, não garantia do escritório.`,
  },
];

export const EXEMPLO_PROBLEMATICO = `CONTRATO DE HONORÁRIOS
O valor de R$ 5.000,00 mensais já inclui todos os tributos, taxas e contribuições, presentes e futuros, nada mais sendo devido pelo contratante.
Em caso de majoração tributária, aplica-se o reequilíbrio dos arts. 373 a 377.
Os honorários de sucumbência não sofrem IBS nem CBS e são isentos.
O cliente terá crédito integral do imposto, que compensará o preço.
Concede-se ainda desconto de 30% no preço, equivalente à redução legal da advocacia.`;

export function preencherMinuta(
  texto: string,
  campos: { escritorio: string; cliente: string; valor: string; vigencia: string },
): string {
  return texto
    .replaceAll("{{ESCRITORIO}}", campos.escritorio)
    .replaceAll("{{CLIENTE}}", campos.cliente)
    .replaceAll("{{VALOR}}", campos.valor)
    .replaceAll("{{VIGENCIA}}", campos.vigencia);
}
