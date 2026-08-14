# vati.links

Webapp para criar, personalizar, acompanhar e redirecionar URLs curtas usando um domínio configurável, como `lk.vati.rocks`.

## Stack

- Next.js + TypeScript
- Material UI
- PostgreSQL
- Prisma
- Vitest + Testing Library
- Playwright
- Docker Compose

## Executar com Docker

Todo o runtime e as dependências ficam nos containers. Na raiz do projeto:

```bash
docker compose up --build
```

Acesse:

- App: http://localhost:3002
- PostgreSQL: `localhost:5433` (a rede interna do Compose continua usando `db:5432`)

Para encerrar:

```bash
docker compose down
```

Para também remover o banco local e demais volumes:

```bash
docker compose down --volumes
```

## Instalar ou atualizar dependências

Sem instalar Node.js na máquina host:

```bash
docker run --rm -v "$PWD:/app" -w /app node:22-bookworm-slim npm install
```

Depois recrie o serviço:

```bash
docker compose up -d --build
```

## Quality gates no container

```bash
docker compose run --rm app npm run lint
docker compose run --rm app npm run typecheck
docker compose run --rm app npm test
docker compose run --rm app npm run build
```

## Banco de dados e migrations

O schema Prisma está em `prisma/schema.prisma`. Para aplicar migrations já versionadas:

```bash
docker compose exec app npm run db:migrate
```

Durante o desenvolvimento, depois de alterar o schema:

```bash
docker compose exec app npm run db:migrate:dev -- --name nome_da_mudanca
```

Os testes de integração usam o PostgreSQL do Compose e rodam sequencialmente para que a limpeza de dados entre casos seja determinística:

```bash
docker compose exec app npm run test:integration
```

### Primeiro administrador

O seed é opcional e não possui credenciais embutidas. Copie o arquivo local ignorado pelo Git:

```bash
cp .env.admin.example .env.admin
```

Edite `.env.admin` na sua máquina e informe nome, e-mail e uma senha com no mínimo 12 caracteres. Depois execute:

```bash
./scripts/create-admin.sh
```

O script não imprime as credenciais, e o arquivo `.env.admin` não é versionado. O comando é idempotente: cria ou atualiza a conta pelo e-mail, normaliza o e-mail e armazena somente um hash Argon2id. Depois da criação, você pode apagar `.env.admin`; uma redefinição futura poderá usar o mesmo fluxo.

Depois da criação, acesse `http://localhost:3002/login`. Contas inativas e credenciais inválidas são rejeitadas com a mesma mensagem genérica.

### Cadastro e aprovação

Pessoas podem solicitar uma conta em `/signup`, mas todo autocadastro nasce com papel `USER` e estado inativo. Um administrador deve acessar **Usuários** e ativar a conta antes do primeiro login. O cliente nunca define papel nem estado da própria conta.

### Redefinição de senha

O fluxo `/forgot-password` usa tokens aleatórios de uso único, persiste apenas seu hash e expira em 30 minutos. No Compose local, `PASSWORD_RESET_DEV_LINK=true` mostra o link na tela para desenvolvimento. Em produção, mantenha essa opção desativada e configure `RESEND_API_KEY` e `RESET_EMAIL_FROM` para envio por e-mail.

### API para aplicações

Ainda não há uma API externa de gestão de links. `/api/auth/*` é interno ao Auth.js e não deve ser usado por integrações. O estado atual e o contrato seguro proposto para `/api/v1` estão em [`docs/API.md`](docs/API.md).

## Variáveis de ambiente

A configuração de referência está em `.env.example`. Segredos reais nunca devem ser versionados.

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL |
| `AUTH_SECRET` | Assinatura das sessões |
| `APP_URL` | Origem da interface administrativa |
| `SHORT_URL_BASE` | Origem pública dos links curtos |
| `IP_HASH_SALT` | Salt usado para anonimizar IPs no tracking |
| `PASSWORD_RESET_DEV_LINK` | Exibe o link de reset na interface local; deve ser `false` em produção |
| `RESEND_API_KEY` | Chave do Resend para envio de redefinição em produção |
| `RESET_EMAIL_FROM` | Remetente verificado dos e-mails de redefinição |
| `ADMIN_NAME` | Nome opcional do primeiro administrador |
| `ADMIN_EMAIL` | E-mail opcional do primeiro administrador |
| `ADMIN_PASSWORD` | Senha opcional do primeiro administrador; mínimo de 12 caracteres |

No Compose local, o app usa `http://localhost:3002` como origem pública. Em staging, `SHORT_URL_BASE` será `https://lk.vati.rocks`.

## Estado atual

Estão implementados autenticação, aprovação administrativa de contas, gestão multiusuário, criação e edição de links, slugs automáticos/personalizados, expiração, ativação, exclusão lógica, tracking anonimizado, QR Code com download, cópia da URL curta e redefinição segura de senha.
