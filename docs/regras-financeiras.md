# Regras financeiras do Precifica

Todas as telas (Dashboard, Relatórios, Produtos e Serviços, Ponto de Equilíbrio) usam a mesma camada de cálculo em `src/lib/calculos.ts`. Os números mensais consideram somente produtos **ativos**.

## Definições

| Indicador | Fórmula | Observação |
|---|---|---|
| Faturamento bruto | Σ preço de venda × quantidade vendida no mês | Receita antes de qualquer custo |
| CMV por unidade | Σ (custo unitário × quantidade × (1 + perda%)) dos ingredientes da ficha | Sem ficha, usa o custo direto salvo no produto |
| CMV do mês | CMV por unidade × quantidade vendida | |
| Custos variáveis do mês | Σ custos variáveis aplicados ao produto × quantidade | Percentuais sobre o preço de venda |
| Margem de contribuição | Faturamento − CMV − Custos variáveis | Quanto sobra para cobrir custos operacionais |
| Custos fixos | Σ custos fixos ativos | |
| Folha | Σ custo de cada funcionário ativo | |
| Custos operacionais | Custos fixos + Folha | |
| Resultado operacional (lucro líquido estimado) | Margem de contribuição − Custos operacionais | Número usado no Dashboard e nos Relatórios |
| Margem percentual | Resultado operacional ÷ Faturamento bruto × 100 | 0 quando não há faturamento |
| Ponto de equilíbrio (unidades) | Custos fixos + folha ÷ Margem de contribuição por unidade | Margem por unidade = preço médio − CMV médio − custos variáveis médios |

## Alocação por produto

- Os custos operacionais são distribuídos entre os produtos **proporcionalmente ao faturamento** de cada um.
- A soma das alocações é igual ao total de custos operacionais, então nenhum custo é contado duas vezes.
- Se não houver faturamento no mês, nada é alocado por produto. O total continua no resultado da empresa, em `custosNaoAlocados`.

## Regras de consistência

- Faturamento nunca é tratado como lucro.
- Taxas de canal entram uma única vez (ver "Canais de venda").
- Custo negativo não é zerado silenciosamente: aparece como está para que o erro de cadastro seja visto.
- Produtos inativos não entram em nenhum indicador.

## Canais de venda

- As taxas ficam no canal (configurações da empresa). Cada produto guarda o preço e a quantidade vendida em cada canal (`vendasPorCanal`). Preço vazio usa o preço normal.
- Custo do canal por unidade = preço × (comissão + pagamento + outras taxas) + taxa fixa + entrega + outros custos.
- **As taxas do canal substituem** as de cartão, Pix, aplicativo e pagamento online cadastradas no produto, para não descontar duas vezes. Se o canal tem entrega, ela substitui o frete. Se o canal não usa embalagem, a do produto é ignorada. Impostos, comissão de vendedor e os demais custos do produto continuam valendo, sobre o preço do canal.
- A quantidade do mês do produto é o total. O que não foi atribuído a um canal fica em "Sem canal", com o preço e as taxas do produto. Se a soma dos canais passa do total, vale a soma.
- Custos fixos e folha são divididos pelo faturamento, também entre os canais. A soma dos canais, mais "Sem canal", é igual ao resultado da empresa.
- Preço para a margem desejada = (CMV + custos em R$) ÷ (1 − custos em % − parte dos fixos e folha − margem desejada).
- Os canais antigos, com taxas dentro do produto, continuam visíveis só para comparação e não entram no resultado.

## Histórico mensal

- O gestor confere e salva o resultado do mês no Dashboard. Nada é gravado sozinho: a quantidade vendida fica igual até alguém trocar, e o mês novo repetiria o anterior.
- Ficam salvos faturamento, CMV, variáveis, fixos e folha. Lucro e margem são calculados a partir deles, com as fórmulas acima.
- Mudar um preço ou custo depois não altera meses já salvos.
- Só dá para salvar o mês atual e o anterior. Mês não salvo aparece como falha no gráfico.

## Testes

`npm test` executa `src/lib/calculos.test.ts`, com casos calculados à mão, incluindo:

- CMV com perda percentual.
- Resultado da empresa com dois produtos e custos fixos.
- Regressão do CMV no Dashboard.
- Rateio que soma exatamente os custos operacionais.
- Mês sem vendas.
- Custo variável percentual descontado uma única vez.
- Relatório de lucratividade igual ao resultado da camada central.

## Pendências conhecidas

- O CMV usa o custo atual da ficha técnica. O histórico de compras guarda os preços antigos, mas não recalcula meses passados: para isso existe o histórico mensal.
- O estoque não é baixado pelas vendas, que são totais estimados do mês. A saída é registrada como uso, perda ou contagem.
- Os custos fixos não são proporcionais ao período. O resultado considera o mês inteiro.
