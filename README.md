# Finet

Finet é uma plataforma financeira premium construída com React, Vite e Node.js. O projeto inclui:

- Interface moderna e responsiva com design fintech
- Cadastro e login seguro com validação de CPF
- Dashboard financeiro com gráficos, metas e previsões
- Controle de transações e histórico financeiro
- Edição de lançamentos, filtros por período/tipo/categoria e exportação CSV
- Sistema de metas e planejamento de conquistas
- Área de investimentos com simulação inteligente
- Backend com autenticação JWT e persistência local em arquivo JSON

## Como rodar o projeto

1. Copie o arquivo de ambiente:

```bash
cp .env.example .env
```

2. Instale as dependências:

```bash
npm install
```

3. Inicie o backend:

```bash
npm run server
```

4. Em outra aba, inicie o frontend:

```bash
npm run dev
```

5. Acesse em `http://localhost:5173`

## Endpoints principais

- `POST /auth/register` — cadastramento de usuário
- `POST /auth/login` — login com JWT
- `POST /auth/forgot-password` — envia código de verificação por e-mail
- `POST /auth/reset-password` — redefine a senha usando o código
- `GET /finance/summary` — resumo financeiro
- `GET /finance/transactions` — lista de movimentações
- `POST /finance/transactions` — criar transação
- `PUT /finance/transactions/:id` — editar transação
- `DELETE /finance/transactions/:id` — excluir transação
- `GET /goals` — metas do usuário
- `POST /goals` — criar nova meta
- `GET /investments/market` — dados de mercado
- `POST /investments/simulate` — simular investimento

## Observações

- O backend salva os dados localmente em `server/data/finet.json`; proteja esse arquivo e use um banco de dados gerenciado antes de publicar o app.
- O resumo mensal e o gráfico consideram os lançamentos registrados; o saldo exibido é o saldo acumulado dos registros, não uma integração com contas bancárias.
- Para habilitar a recuperação de senha, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` e um `PASSWORD_RESET_SECRET` aleatório com pelo menos 32 caracteres no `.env`. O código expira em 10 minutos e aceita até 5 tentativas.
- O design do frontend foi construído com Tailwind CSS e componentes React.
