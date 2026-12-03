# Finet

Finet é uma plataforma financeira front-end construída com React e Vite. O projeto inclui:

- Interface moderna e responsiva com design fintech
- Cadastro e login seguro com validação de CPF
- Dashboard financeiro com gráficos, metas e previsões
- Controle de transações e histórico financeiro
- Edição de lançamentos, filtros por período/tipo/categoria e exportação CSV
- Sistema de metas e planejamento de conquistas
- Área de investimentos com simulação inteligente
- Dados persistidos no navegador com `localStorage`

## Como rodar o projeto

1. Instale as dependências:

```bash
npm install
```

2. Inicie o frontend:

```bash
npm run dev
```

3. Acesse em `http://localhost:5173`

## Observações

- Este projeto é um protótipo front-end; os dados ficam somente no navegador.
- O resumo mensal e o gráfico consideram os lançamentos registrados; o saldo exibido é o saldo acumulado dos registros, não uma integração com contas bancárias.
- O design do frontend foi construído com Tailwind CSS e componentes React.
