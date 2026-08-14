# API para integrações

## Estado atual

A aplicação ainda não expõe uma API de gestão de links para sistemas externos.

As rotas HTTP existentes são:

- `GET /:slug`: redirecionamento público do link curto;
- `/api/auth/*`: endpoints internos do Auth.js para login da interface web.

Os endpoints do Auth.js não são um contrato de integração e não devem ser consumidos por outros apps. Hoje, criação, edição, ativação e consulta de links acontecem por Server Actions autenticadas pela sessão da interface.

## Contrato recomendado para a API v1

A primeira API pública deve ser versionada em `/api/v1` e usar API keys revogáveis, nunca e-mail/senha nem cookies copiados do navegador.

### Autenticação

```http
Authorization: Bearer lk_live_<token>
Content-Type: application/json
```

Regras de segurança:

- mostrar o token somente uma vez na criação;
- persistir apenas o hash do token;
- permitir nome, expiração, revogação e rotação da chave;
- associar a chave a um usuário ativo e ao seu escopo;
- rejeitar imediatamente chaves de usuários desativados;
- aplicar rate limiting distribuído em produção;
- registrar auditoria sem armazenar o token bruto.

### Endpoints propostos

#### Criar link

```http
POST /api/v1/links
```

```json
{
  "destinationUrl": "https://vati.rocks/campanha",
  "slug": "campanha-2026",
  "title": "Campanha 2026",
  "expiresAt": "2026-12-31T23:59:59.000Z"
}
```

Resposta `201 Created`:

```json
{
  "id": "...",
  "slug": "campanha-2026",
  "shortUrl": "https://lk.vati.rocks/campanha-2026",
  "destinationUrl": "https://vati.rocks/campanha",
  "title": "Campanha 2026",
  "active": true,
  "expiresAt": "2026-12-31T23:59:59.000Z"
}
```

#### Listar links do proprietário

```http
GET /api/v1/links?cursor=<cursor>&limit=50
```

#### Consultar um link

```http
GET /api/v1/links/:id
```

#### Editar um link

```http
PATCH /api/v1/links/:id
```

#### Ativar ou desativar

```http
PATCH /api/v1/links/:id/status
```

```json
{ "active": false }
```

#### Excluir logicamente

```http
DELETE /api/v1/links/:id
```

### Autorização

A API deve reutilizar os mesmos serviços de domínio usados pela interface:

- usuário comum acessa somente seus próprios links;
- administrador pode operar links de qualquer proprietário quando o escopo da chave permitir;
- conta inativa não pode criar nem administrar links;
- validações de URL, slug, expiração e rotas reservadas são idênticas às da interface.

### Erros

Formato recomendado:

```json
{
  "error": {
    "code": "INVALID_DESTINATION_URL",
    "message": "URL de destino inválida"
  }
}
```

Status principais:

- `400`: payload inválido;
- `401`: chave ausente ou inválida;
- `403`: chave sem escopo ou usuário inativo;
- `404`: recurso inexistente ou pertencente a outro usuário;
- `409`: slug já utilizado;
- `429`: limite de requisições excedido.

## Próxima fatia recomendada

Para tornar essa API utilizável, ainda é necessário implementar:

1. modelo de API keys com hash, escopos, expiração e revogação;
2. tela para criar e revogar chaves;
3. middleware de autenticação da API;
4. endpoints `/api/v1/links`;
5. rate limiting distribuído;
6. OpenAPI 3.1 e exemplos em cURL/TypeScript;
7. testes de integração e E2E da gestão de chaves.
