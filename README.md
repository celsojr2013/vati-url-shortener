# vati.links

Webapp para criar, personalizar, acompanhar e redirecionar URLs curtas usando um domínio configurável, como `lk.vati.rocks`.

## Stack

- Next.js + TypeScript
- Material UI
- PostgreSQL
- Redis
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
- OpenAPI 3.1: http://localhost:3002/openapi.json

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
docker compose run --rm app npm run test:integration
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

### Analytics sem cookies

Cada redirecionamento válido alimenta a tela **Estatísticas** com cliques totais, eventos analisados, visitantes únicos por dia, humanos/bots e rankings de país, região, dispositivo, navegador, sistema operacional, hostname de origem e campanha UTM. Os cards dos links e QR Codes possuem acesso direto ao filtro correspondente.

O processamento não persiste IP, User-Agent ou URL completa de referência. O identificador de visitante é um HMAC pseudônimo que usa somente o prefixo de rede e muda diariamente. Eventos expiram por padrão em 90 dias. Consulte [`docs/PRIVACY.md`](docs/PRIVACY.md) para dados coletados, configuração de proxy e limitações de precisão/LGPD.

### API para aplicações

A API externa versionada está disponível em `/api/v1`. Crie chaves revogáveis na tela **API**, escolha escopos de leitura, escrita e administração e copie o token exibido uma única vez. A API oferece CRUD completo, status, soft delete, paginação por cursor, isolamento por proprietário, auditoria e rate limiting distribuído no Redis.

O guia com exemplos cURL/TypeScript está em [`docs/API.md`](docs/API.md), e o contrato OpenAPI 3.1 é servido em [`/openapi.json`](http://localhost:3002/openapi.json). `/api/auth/*` continua sendo interno ao Auth.js e não deve ser usado por integrações.

## Variáveis de ambiente

A configuração de referência está em `.env.example`. Segredos reais nunca devem ser versionados.

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL |
| `AUTH_SECRET` | Assinatura das sessões |
| `APP_URL` | Origem da interface administrativa |
| `SHORT_URL_BASE` | Origem pública dos links curtos |
| `IP_HASH_SALT` | Segredo do HMAC diário usado na estimativa pseudonimizada de visitantes |
| `TRACKING_TRUST_PROXY_IP_HEADERS` | Aceita IP encaminhado apenas de proxy confiável; padrão `false` |
| `TRACKING_TRUST_PROXY_GEO_HEADERS` | Aceita país/região apenas de proxy confiável; padrão `false` |
| `CLICK_EVENT_RETENTION_DAYS` | Retenção dos eventos anônimos; padrão de 90 dias |
| `PASSWORD_RESET_DEV_LINK` | Exibe o link de reset na interface local; deve ser `false` em produção |
| `REDIS_URL` | Conexão Redis para rate limiting distribuído; obrigatória em produção |
| `API_RATE_LIMIT_MAX` | Máximo de requisições por chave em cada janela |
| `API_AUTH_RATE_LIMIT_MAX` | Máximo de tentativas de autenticação por origem em cada janela |
| `API_RATE_LIMIT_WINDOW_SECONDS` | Duração da janela do rate limit em segundos |
| `API_RATE_LIMIT_TIMEOUT_MS` | Timeout fail-fast de conexão/comando Redis; padrão de 1 segundo |
| `API_IDEMPOTENCY_TTL_SECONDS` | Retenção de respostas idempotentes de criação; padrão de 24 horas |
| `RESEND_API_KEY` | Chave do Resend para envio de redefinição em produção |
| `RESET_EMAIL_FROM` | Remetente verificado dos e-mails de redefinição |
| `ADMIN_NAME` | Nome opcional do primeiro administrador |
| `ADMIN_EMAIL` | E-mail opcional do primeiro administrador |
| `ADMIN_PASSWORD` | Senha opcional do primeiro administrador; mínimo de 12 caracteres |

No Compose local, o app usa `http://localhost:3002` como origem pública. Em staging, `SHORT_URL_BASE` será `https://lk.vati.rocks`.

## Estado atual

Estão implementados autenticação, aprovação administrativa de contas, gestão multiusuário, criação e edição de links, slugs automáticos/personalizados, expiração, ativação, exclusão lógica, analytics privacy-first sem cookies, QR Code com download, cópia da URL curta, redefinição segura de senha e API v1 completa com chaves de escopo, idempotência, auditoria, OpenAPI e rate limiting distribuído.
