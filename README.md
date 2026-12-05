# Precifica - Calculadora de Precificação para Pequenas Empresas

Um aplicativo web completo, responsivo e em português do Brasil para calcular a precificação geral de uma empresa.

## Funcionalidades

### 📊 Dashboard
- Resumo do mês: faturamento estimado, custos totais, lucro líquido, margem de lucro
- Ponto de equilíbrio em reais e quantidade de vendas
- Gráficos de custos por categoria e evolução do faturamento
- Tabela de lucratividade por produto/serviço

### 🏢 Cadastro da Empresa
- Nome, segmento, tipo de pessoa (MEI, ME, LTDA), regime tributário
- Estado, cidade, meta de faturamento mensal, margem de lucro desejada

### 💰 Custos Fixos Mensais
- Cadastro, edição e exclusão de custos fixos
- Categorias: aluguel, água/luz/internet/telefone, internet/sistemas, contador, software, marketing, empréstimos, outros
- Data de vencimento, status ativo/inativo
- Totalizador automático

### 👥 Folha de Pagamento
- Cadastro de funcionários com nome, cargo, salário bruto, jornada
- Benefícios, encargos trabalhistas, comissões, vale-transporte, vale-alimentação
- INSS patronal, FGTS, 13º e férias proporcionais (provisionados mensalmente)
- Cálculo automático do custo total por funcionário

### 📦 Custos Variáveis
- Custos ligados às vendas: mercadoria, embalagem, frete, comissões
- Taxas: maquininha/cartão, Pix, apps de delivery (iFood, Rappi, 99), pagamento online (Mercado Pago, PagSeguro, Stripe, Asaas)
- Impostos sobre venda
- Três tipos de cálculo: valor fixo por venda, % sobre preço de venda, % sobre faturamento

### 🛍️ Produtos e Serviços
- Cadastro com nome, categoria, custo direto, custos variáveis aplicáveis
- Preço atual de venda, margem desejada, quantidade vendida no mês
- Cálculo automático: custo total = custo direto + custos variáveis + rateio de custos fixos/folha
- Preço sugerido = custo total / (1 - margem desejada)
- Arredondamento psicológico opcional (ex: R$ 29,90)

### 🧮 Simulador de Preço
- Entrada: preço de venda, custo do produto, taxas de cartão/Pix/delivery, impostos, outros custos
- Saída em tempo real: receita líquida, lucro por venda, margem de lucro, preço mínimo para margem desejada
- Alertas visuais para prejuízo e margem abaixo da meta

### ⚖️ Ponto de Equilíbrio
- Cálculo automático: custos fixos totais, custos variáveis médios, margem de contribuição
- Ponto de equilíbrio em reais e em quantidade de vendas
- Quanto falta vender para atingir a meta de lucro
- Análise de sensibilidade (cenários de mudança de preço/custos)

### 📈 Relatórios
- Custos por categoria
- Lucratividade por produto/serviço
- Folha de pagamento detalhada
- Taxas de pagamento e apps
- Comparação mensal (simulada)
- Exportação em **PDF** e **Excel/CSV**
- Backup completo em JSON

### ⚙️ Configurações
- Taxas e percentuais padrão editáveis
- Tema: claro, escuro ou sistema
- Arredondamento psicológico automático
- Backup/Restores via JSON
- Limpeza total de dados (zona de perigo)

## Tecnologias

- **Next.js 15** (App Router)
- **React 19** com TypeScript
- **Tailwind CSS** para estilização
- **Recharts** para gráficos
- **jspdf + jspdf-autotable** para exportação PDF
- **xlsx** para exportação Excel
- **lucide-react** para ícones
- **localStorage** para persistência de dados (sem backend necessário)

## Instalação e Execução

```bash
# Entrar no diretório do projeto
cd pricing-app

# Instalar dependências
npm install

# Executar em modo desenvolvimento
npm run dev
```

O aplicativo estará disponível em `http://localhost:3000`

## Build de Produção

```bash
# Gerar build otimizado
npm run build

# Executar versão de produção
npm start
```

## Estrutura do Projeto

```
src/
├── app/                    # Páginas (App Router)
│   ├── dashboard/         # Dashboard principal
│   ├── empresa/           # Cadastro da empresa
│   ├── custos-fixos/      # Custos fixos
│   ├── folha/             # Folha de pagamento
│   ├── custos-variaveis/  # Custos variáveis
│   ├── produtos/          # Produtos e serviços
│   ├── simulador/         # Simulador de preço
│   ├── ponto-equilibrio/  # Ponto de equilíbrio
│   ├── relatorios/        # Relatórios com exportação
│   └── configuracoes/     # Configurações do sistema
├── components/
│   ├── ui/                # Componentes base (Button, Input, Card, Modal, Table, etc.)
│   ├── forms/             # Formulários específicos de cada entidade
│   ├── charts/            # Gráficos (Recharts)
│   └── layout/            # Layout, Sidebar, Header
├── hooks/                 # Custom hooks para estado e localStorage
├── lib/                   # Utilitários e cálculos financeiros
│   ├── calculos.ts       # Todas as fórmulas financeiras
│   └── utils.ts          # Helpers, localStorage, formatação
└── types/                 # TypeScript types e interfaces
```

## Dados de Exemplo

O sistema vem com dados de exemplo pré-carregados para um restaurante:
- Empresa configurada
- 6 custos fixos (aluguel, luz, internet, contador, software, marketing)
- 3 funcionários (gerente, atendente, cozinheiro)
- 7 custos variáveis (taxas de cartão, Pix, iFood, Rappi, embalagem, impostos)
- 5 produtos (prato executivo, hambúrguer, pizza, refrigerante, sobremesa)

## Persistência de Dados

Todos os dados são salvos automaticamente no **localStorage** do navegador:
- Não requer banco de dados
- Funciona offline após primeiro carregamento
- Backup/Restore via JSON nas configurações
- Dados persistem entre sessões

## Responsividade

- **Mobile**: Layout em coluna única, sidebar colapsável
- **Tablet**: Layout adaptado com grids de 2 colunas
- **Desktop**: Layout completo com sidebar fixa e grids de 4 colunas

## Acessibilidade

- Semântica HTML5 correta
- Navegação por teclado
- ARIA labels nos componentes interativos
- Contraste de cores adequado
- Suporte a leitores de tela

## Licença

MIT License - Sinta-se livre para usar, modificar e distribuir.