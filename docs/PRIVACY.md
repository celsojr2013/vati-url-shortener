# Analytics de cliques e privacidade

O vati.links coleta métricas básicas de acesso sem cookies e sem criar um identificador persistente no navegador.

## Dados persistidos

Para cada clique válido, o sistema pode registrar:

- data e hora;
- país e região aproximados, quando fornecidos por um proxy confiável;
- categoria do dispositivo (`DESKTOP`, `MOBILE`, `TABLET`, `BOT` ou `UNKNOWN`);
- família do navegador e do sistema operacional;
- idioma primário;
- somente o hostname de referência, sem path ou query string;
- `utm_source`, `utm_medium`, `utm_campaign` e `utm_content`, limitados a 100 caracteres;
- indicação aproximada de bot ou serviço de preview;
- identificador pseudônimo diário opcional para estimar visitantes únicos.

O sistema não persiste:

- IP bruto;
- User-Agent bruto;
- URL completa de referência;
- latitude ou longitude;
- cookie ou identificador permanente de visitante;
- fingerprint capaz de acompanhar a mesma pessoa entre dias.

## Visitantes únicos diários

Quando `TRACKING_TRUST_PROXY_IP_HEADERS=true`, o endereço recebido de um proxy confiável é reduzido a uma rede `/24` no IPv4 ou `/48` no IPv6. O prefixo, a data UTC e a categoria do dispositivo alimentam um HMAC-SHA256 com `IP_HASH_SALT`.

Somente o resultado do HMAC é persistido. A data faz o identificador mudar diariamente, impedindo correlação direta entre dias. Bots reconhecidos não entram na métrica de visitantes únicos.

Esse processo é uma **pseudonimização**, não uma garantia de anonimização jurídica absoluta. A configuração e a base legal devem ser avaliadas conforme o contexto de uso e a LGPD.

## País e região

Geolocalização é aceita somente quando `TRACKING_TRUST_PROXY_GEO_HEADERS=true`. São reconhecidos headers comuns de Cloudflare, Vercel e App Engine, além de `x-geo-region` para uma infraestrutura controlada.

Esses headers devem ser sobrescritos ou removidos no proxy de entrada. Não habilite a opção se clientes puderem enviar headers diretamente à aplicação. O Cloud Run isoladamente não garante que todos os headers geográficos estejam disponíveis; um CDN/proxy confiável ou uma etapa de enriquecimento controlada pode ser necessária.

Localização por rede é aproximada e pode estar incorreta por causa de VPN, proxy, rede corporativa ou operadora móvel.

## Retenção

`CLICK_EVENT_RETENTION_DAYS` define a retenção, com padrão de 90 dias e intervalo permitido de 1 a 3650 dias. A aplicação executa uma limpeza oportunista no máximo uma vez por hora por instância ativa. Falhas nessa limpeza ou na gravação das métricas não impedem o redirecionamento do link.

## Limitações

- Bloqueadores e políticas do navegador podem omitir idioma e referência.
- Aplicativos móveis frequentemente não enviam `Referer`.
- User-Agents podem ser alterados e não garantem identificação exata do dispositivo.
- Bots desconhecidos podem ser classificados como humanos e vice-versa.
- O contador histórico pode ser maior que “eventos analisados”, pois cliques anteriores à implantação do analytics não possuem evento detalhado.
