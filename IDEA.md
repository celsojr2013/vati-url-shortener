# URL Shortener — vati.links

Webapp simples para criação e redirecionamento de URLs curtas em um domínio configurável, inicialmente `lk.vati.rocks`.

## Objetivo do MVP

- Criar links curtos automáticos com slug Base62.
- Permitir slugs personalizados.
- Gerar QR Code para a URL curta.
- Oferecer dashboard de gestão dos próprios links.
- Manter gestão administrativa básica de usuários e de todos os links.
- Registrar total e último acesso de cada link.

Exemplos:

```text
lk.vati.rocks/aQ23A
lk.vati.rocks/meulinkpersonalizado
```

A implementação segue o plano em `.hermes/plans/2026-08-13_165215-url-shortener-mvp.md` e roda localmente em containers Docker.
