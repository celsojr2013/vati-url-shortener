# API v1 para integrações

A API de gestão de links está disponível em `/api/v1`. O contrato OpenAPI 3.1 executável fica em [`public/openapi.json`](../public/openapi.json) e é servido pela aplicação em `/openapi.json`.

## 1. Criar uma chave

1. Entre na interface administrativa.
2. Acesse **API** no menu.
3. Informe um nome, expiração opcional e os escopos necessários.
4. Copie o token exibido no popup. Ele aparece somente uma vez.

Formato do token:

```text
lk_live_<prefixo>_<segredo>
```

Somente o SHA-256 do token completo é persistido. O prefixo visível serve para identificar a chave. Para rotacionar uma credencial, crie uma nova, altere o consumidor e revogue a antiga.

## 2. Escopos

| Escopo | Permissão |
| --- | --- |
| `LINKS_READ` | Listar e consultar links |
| `LINKS_WRITE` | Criar, editar, ativar, desativar e excluir links |
| `LINKS_ADMIN` | Permitir que uma chave de usuário `ADMIN` alcance links de todos os proprietários |

`LINKS_ADMIN` não substitui `LINKS_READ` ou `LINKS_WRITE`. Um administrador sem `LINKS_ADMIN` continua limitado aos próprios links. Usuários comuns não podem criar chaves com esse escopo.

## 3. Autenticação

```http
Authorization: Bearer lk_live_<prefixo>_<segredo>
Content-Type: application/json
```

Chaves ausentes, inválidas, revogadas, expiradas ou pertencentes a contas inativas retornam `401` com a mesma mensagem genérica.

## 4. Endpoints

| Método | Endpoint | Escopo | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/v1/links` | `LINKS_WRITE` | Criar link |
| `GET` | `/api/v1/links?limit=50&cursor=...` | `LINKS_READ` | Listar links com paginação por cursor |
| `GET` | `/api/v1/links/:id` | `LINKS_READ` | Consultar link |
| `PATCH` | `/api/v1/links/:id` | `LINKS_WRITE` | Editar campos enviados |
| `PATCH` | `/api/v1/links/:id/status` | `LINKS_WRITE` | Ativar ou desativar |
| `DELETE` | `/api/v1/links/:id` | `LINKS_WRITE` | Excluir logicamente |

A exclusão retorna `204`. Um recurso inexistente, excluído ou pertencente a outro usuário retorna o mesmo `404`, evitando revelar sua existência.

### Criar

```bash
curl --request POST 'http://localhost:3002/api/v1/links' \
  --header "Authorization: Bearer $VATI_LINKS_API_KEY" \
  --header 'Idempotency-Key: campanha-2026-criacao-1' \
  --header 'Content-Type: application/json' \
  --data '{
    "destinationUrl": "https://vati.rocks/campanha",
    "slug": "campanha-2026",
    "title": "Campanha 2026",
    "expiresAt": "2030-12-31T23:59:59.000Z"
  }'
```

Resposta `201`:

```json
{
  "data": {
    "id": "4d45b3d2-a830-41c1-b040-42ab89508a66",
    "slug": "campanha-2026",
    "shortUrl": "http://localhost:3002/campanha-2026",
    "destinationUrl": "https://vati.rocks/campanha",
    "title": "Campanha 2026",
    "active": true,
    "expiresAt": "2030-12-31T23:59:59.000Z",
    "ownerId": "529708cb-d930-4376-848f-bf4c62930fdd",
    "clickCount": "0",
    "lastClickedAt": null,
    "createdAt": "2026-08-14T20:00:00.000Z",
    "updatedAt": "2026-08-14T20:00:00.000Z"
  }
}
```

`clickCount` é uma string decimal para preservar o `BigInt` sem perda de precisão em JavaScript.

#### Idempotência

Envie `Idempotency-Key` no `POST` para tornar retries seguros. A chave aceita de 1 a 128 caracteres alfanuméricos, `.`, `_`, `:`, ou `-`, e é isolada por API key.

- mesma chave e mesmo payload: retorna novamente o `201` original com `Idempotency-Replayed: true`, sem criar outro link;
- mesma chave e payload diferente: retorna `409 IDEMPOTENCY_CONFLICT`;
- sem o header: cada chamada é uma nova criação;
- o registro expira após `API_IDEMPOTENCY_TTL_SECONDS` (24 horas por padrão).

### Listar e paginar

```bash
curl 'http://localhost:3002/api/v1/links?limit=50' \
  --header "Authorization: Bearer $VATI_LINKS_API_KEY"
```

```json
{
  "data": [],
  "meta": {
    "limit": 50,
    "nextCursor": null
  }
}
```

Quando `nextCursor` não for `null`, envie-o sem interpretar:

```text
GET /api/v1/links?limit=50&cursor=<nextCursor>
```

### Editar parcialmente

Somente os campos enviados são alterados. `title: null` remove o título e `expiresAt: null` remove a expiração.

```bash
curl --request PATCH 'http://localhost:3002/api/v1/links/<id>' \
  --header "Authorization: Bearer $VATI_LINKS_API_KEY" \
  --header 'Content-Type: application/json' \
  --data '{"title":"Novo título","expiresAt":null}'
```

### Alterar status

```bash
curl --request PATCH 'http://localhost:3002/api/v1/links/<id>/status' \
  --header "Authorization: Bearer $VATI_LINKS_API_KEY" \
  --header 'Content-Type: application/json' \
  --data '{"active":false}'
```

### TypeScript

```ts
const response = await fetch(`${baseUrl}/api/v1/links`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.VATI_LINKS_API_KEY}`,
    "Idempotency-Key": crypto.randomUUID(),
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    destinationUrl: "https://vati.rocks/campanha",
    slug: "campanha-2026",
  }),
});

if (!response.ok) {
  const failure = await response.json();
  throw new Error(`${failure.error.code}: ${failure.error.message} (${failure.error.requestId})`);
}

const { data: link } = await response.json();
```

Nunca envie a chave para código client-side ou bundle do navegador. Integrações web devem chamar a API a partir de um backend/BFF.

## 5. Erros

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "URL de destino inválida",
    "requestId": "f9f14389-304f-46e9-aeb1-31081a105d63"
  }
}
```

| Status | Códigos principais |
| --- | --- |
| `400` | `INVALID_REQUEST`, `INVALID_JSON` |
| `401` | `UNAUTHORIZED` |
| `403` | `INSUFFICIENT_SCOPE` |
| `404` | `NOT_FOUND` |
| `409` | `SLUG_ALREADY_EXISTS`, `IDEMPOTENCY_CONFLICT` |
| `429` | `RATE_LIMIT_EXCEEDED` |
| `503` | `RATE_LIMIT_UNAVAILABLE` |

Toda resposta inclui `X-Request-Id`. Respostas autenticadas também incluem `X-RateLimit-Limit`, `X-RateLimit-Remaining` e `X-RateLimit-Reset`. Em `429`, respeite `Retry-After`.

## 6. Rate limiting e auditoria

O limite é distribuído no Redis por origem antes da autenticação e por chave após uma autenticação válida, configurado por:

- `REDIS_URL`;
- `API_RATE_LIMIT_MAX` (padrão `100`);
- `API_AUTH_RATE_LIMIT_MAX` (padrão `300`);
- `API_RATE_LIMIT_WINDOW_SECONDS` (padrão `60`);
- `API_RATE_LIMIT_TIMEOUT_MS` (padrão `1000`, limitado entre `100` e `5000`).

Respostas idempotentes são mantidas no PostgreSQL por `API_IDEMPOTENCY_TTL_SECONDS` (padrão `86400`).

Em produção, a ausência, indisponibilidade ou timeout do Redis bloqueia a API com `503` (fail-closed). A offline queue é desativada para evitar requisições penduradas. Desenvolvimento sem `REDIS_URL` usa fallback em memória. O proxy de produção deve sobrescrever `X-Forwarded-For` para que o limite pré-autenticação represente a origem real.

Cada requisição autenticada registra no PostgreSQL apenas chave, `requestId`, método, path sem query string, status e data. Token, headers, body e parâmetros de query não são registrados.

## 7. Regras compartilhadas

A API reutiliza os mesmos serviços da interface:

- validação de URL e bloqueio de loops para o próprio encurtador;
- formato e lista reservada de slugs;
- unicidade global do slug;
- expiração futura;
- soft delete;
- isolamento por proprietário;
- revalidação imediata do usuário ativo em cada chamada.
