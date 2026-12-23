# Divergências em relação à calculadora da Receita

Referência: [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular), commit `0d4b073da96db8d015e50736d1552bbc7623224e`, release 1.7.3, de 26 de novembro de 2026. Licença MIT. O aviso está em `src/motor/dados/NOTICE.md`.

O motor em `src/motor` é TypeScript. Não embute a JVM. Os números abaixo foram conferidos contra o gabarito e os exemplos que acompanham aquele commit, com a mesma política numérica (conta exata, HALF_EVEN, valor com 2 casas, alíquota com 4).

## Casos que fecham

| Conjunto | Casos | Resultado |
| --- | --- | --- |
| Gabarito `Teste_Varios_Itens` | 262 itens | iguais, campo a campo |
| Compra governamental | 6 cenários | iguais, campo a campo |
| Exemplo de `docs/exemplos.md` (arroz, cerveja com IS, educação) | 3 itens e o total | iguais |
| Base unificada da NF-e em 2027 | 1 operação | 870,00 / 840,00 / 1.060,00 |
| Alíquota de referência de 2026, sem alíquota informada | 1 operação de R$ 1.000 | CBS 9,00; IBS UF 1,00; IBS municipal 0,00 |
| Art. 127, classificação `200056`, redução de 30% | 1 operação | alíquota efetiva 70% da informada |

Não sobrou divergência numérica nesses conjuntos. A suíte `src/motor/receita.test.ts` falha se algum campo deixar de bater.

A regressão oficial da Receita também não compara `memoriaCalculo` nem `calculoSimulado`. Este motor segue o mesmo corte.

## Divergências intencionais

### 1. Memória de cálculo em texto

- Entrada: qualquer item do gabarito.
- Receita: parágrafo em `memoriaCalculo`.
- Este motor: não emite o parágrafo. A classificação, o CST, o artigo e as expressões ficam nas tabelas.
- Motivo: o texto é template, não é o valor do tributo. A própria regressão da Receita o ignora.
- Intencional: sim.

### 2. NCM 02013000 com `cClassTrib` 200035, o item 4 do exemplo publicado

- Entrada: a operação de quatro itens em `docs/exemplos.md` da Receita.
- Receita: o item 4 sai como `INCONSISTENCIA_ENTRADA` (código REG-011, NCM não vinculada). No endpoint estrito a operação inteira é rejeitada. O total soma só os três itens válidos.
- Este motor: não carrega o catálogo de vínculos NCM/NBS. Se a classificação existir, o item é calculado.
- O teste do exemplo usa só os três itens válidos e confere o total publicado (base 1.465,00, CBS 56,76, IBS 0,64, IS 15,00).
- Intencional: sim.

### 3. Alíquotas informadas em 2026

- Receita: `aliquotasNominais` é proibido até o fim de 2026 e obrigatório a partir de 2027 quando o CST tem grupo de IBS/CBS.
- Este motor: aceita alíquota informada em qualquer ano. Sem ela, usa a referência de 2026. A partir de 2027, sem referência e sem alíquota informada, devolve o erro `ALIQUOTA`.
- Motivo: a migração V0053 da Receita apagou as referências de CBS e IBS posteriores a 2026. O escritório ainda precisa projetar 2027–2033 com a CBS provisória do TCU, e essa projeção continua em `src/data/parametros.ts`.
- Intencional: sim.

### 4. Partilha do IBS na tela de honorários

- 2026: a tabela da Receita é CBS 0,90%, IBS estadual 0,10% e IBS municipal 0%. O documento do escritório usa essa partilha. A soma do IBS continua 0,10%.
- 2027 e 2028: não há referência na Receita. O protótipo divide o IBS de teste de 0,1% meio a meio entre UF e município. Isso é leitura deste escritório, não um retorno da calculadora oficial.
- 2029 a 2033: o IBS estimado é lançado inteiro na UF, e a tela diz isso. Não há partilha oficial na tabela.
- Intencional: sim.

### 5. Monofasia, ajuste e transferência de crédito

- Classificações com `possuiAjuste` ou `possuiMonofasia` (combustíveis, CST 620, 800, 810, 811) respondem `NAO_IMPLEMENTADO`.
- A Receita lança `ErroFaltaImplementacaoException` quando o tratamento marca ajuste. O gabarito de 262 itens não contém esses códigos.
- Intencional: sim. Ficam fora do uso de um escritório de advocacia.

### 6. XML, base da NFS-e e DAS

- Geração e validação de XML, a base unificada da NFS-e e o cálculo do DAS não foram portados.
- Intencional: sim. O protótipo já não calcula o DAS.

### 7. Casas da base unificada no markdown da Receita

- `docs/exemplos.md` da Receita imprime `870.00000000`.
- O código 1.7.3 publica com duas casas (`arredondarValorFiscal`).
- O valor é o mesmo: 870,00, 840,00 e 1.060,00. Este motor segue o código.
- Intencional: sim.

### 8. Marca `calculoSimulado`

- A Receita liga essa marca quando a alíquota foi informada pelo contribuinte.
- Este motor não copia o booleano. A regressão oficial também o exclui.
- Intencional: sim.
