# Pedregais: qualificação e alertas comerciais

## Comportamento

O endpoint `/api/pedregais-inquiry` aceita os nomes portugueses existentes e os aliases `name`, `phone`, `financing_method`, `move_timeframe`, `visit_type`, `privacy_accepted`, `source_url`, `property_id` e `property_slug`. O imóvel deste formulário é validado no servidor: `4e68a24a-d3e5-4701-8247-20501318857e`, slug `pedregais`. URLs de origem apenas são aceites no domínio configurado e no caminho de Pedregais. Respostas, consentimento e referência do imóvel ficam em `inquiries.qualification`; o texto original da comunicação e os campos de contacto continuam disponíveis.

A captura do website já existente continua responsável por criar/deduplicar o contacto, criar o negócio e registar a comunicação. Na mesma transação, a nova hidratação preenche os campos vazios da ficha e guarda o primeiro questionário em `crm_contacts.qualification`, com `primary_property_id`. As restantes submissões continuam integralmente em `inquiries` e no histórico. Uma ficha já hidratada mantém as edições manuais feitas posteriormente pelos consultores, mesmo em reenvios ou reprocessamentos.

O orçamento derivado do preço do imóvel é explicitamente identificado como **referência do imóvel, por confirmar**. Não é uma declaração de capacidade financeira do cliente. A tipologia mostra T4 quando existem quatro quartos. O imóvel de origem aparece antes dos matches genéricos e é retirado dessa lista para evitar duplicação.

Pontuação inicial de uma visita qualificada: 40 pelo pedido de visita; 25 por capitais próprios/crédito aprovado, 10 por crédito por pedir ou 5 por venda prévia; 25 para mudança até três meses, 15 para três a seis meses ou 5 para prazo superior. Resultado 50–90, respeitando a pontuação superior já existente. Os limiares existentes mantêm-se: quente >=75, morna >=50, fria <50. Não há classificação por nacionalidade ou outros atributos sensíveis.

## Email e configuração

A transação cria um outbox privado com uma entrada única por contacto. Depois do commit, `@vercel/functions.waitUntil` processa a notificação sem bloquear a resposta do formulário. Falhas de email ficam registadas no outbox e nos logs, sem devolver erro de submissão ao cliente.

O mailer continua a ser Resend, com as variáveis existentes `RESEND_API_KEY`, `FROM_EMAIL`, `FROM_NAME`, `SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_URL` ou `VITE_SUPABASE_URL`. Os defaults existentes de remetente e URL mantêm-se.

- Sem configuração adicional: envia para todos os perfis `crm_users` ativos com função `consultor`, `diretor` ou `admin`, os equivalentes comerciais no esquema real. Perfis inativos ou de marketing/assistência não entram nessa seleção.
- `CRM_SALES_ALERT_RECIPIENTS` é uma lista opcional de emails separados por vírgula, ponto-e-vírgula ou espaço. Substitui os destinatários por função. Sem destinatários ativos, usa o `PROPERTY_INQUIRY_EMAIL` existente como fallback.
- Destinatários e conteúdo são congelados na primeira tentativa. O assunto é `[Nova Lead] {nome} — {imóvel} ({financiamento})`, com fallback para campos ausentes. HTML e texto incluem contacto, respostas, origem, pontuação/temperatura, responsável e CTA direto para `/crm/leads/{id}`.
- `crm_settings.web_lead_alerts` controla `enabled` e `forms`, inicialmente `["pedregais"]`. Outros endpoints podem aderir fornecendo `qualification.form_id`, os campos disponíveis e chamando `scheduleWebLeadAlert(inquiryId)` depois de gravar. A lista não ativa automaticamente integrações que ainda não enviem esses dados.

As RPCs de claim/conclusão apenas aceitam a role de serviço. Um claim atómico com lease de dez minutos impede processamento concorrente. O ID do outbox é a chave de idempotência Resend; `alert_sent_at` impede novos envios concluídos. Uma tentativa ambígua com mais de 23 horas passa a `needs_review` para não ultrapassar a janela de idempotência de 24 horas do fornecedor. Não se promete entrega exatamente uma vez em falhas distribuídas fora dessa janela.

Um reenvio do mesmo pedido tenta processar novamente entradas pendentes/falhadas. Não foi instalado um cron: para recuperação sem nova submissão, um operador pode executar o worker numa rotina protegida do servidor. Nunca executar o worker no browser nem expor a chave de serviço.

## Migração

Ficheiro: `supabase/migrations/20261229151805_hydrate_web_leads_and_sales_alerts.sql`.

Foi gerado com:

```powershell
supabase migration new hydrate_web_leads_and_sales_alerts
```

Aplicar **antes** do endpoint/frontend novos, no projeto Trata, por migração normal (`supabase db push` apenas num checkout com o histórico remoto alinhado) ou pela ferramenta Supabase `apply_migration`, com nome `hydrate_web_leads_and_sales_alerts` e o conteúdo integral do ficheiro. Não executar duas vezes nem executar scripts antigos de reposição da base.

A migração é aditiva. Recupera respostas de pedidos Pedregais históricos identificados pelo imóvel e pelo formato exato do endpoint. Não recria contactos apagados, não substitui campos já preenchidos e não envia emails retroativos. Não existe importação de dados de demonstração.

## Verificação

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Lint e typecheck são direcionados ao fluxo novo; o projeto legado não tinha esses comandos. A suite de integração usa o endpoint real, PostgreSQL isolado (PGlite), a migração, a ficha React real e Resend simulado. Verifica aliases e compatibilidade com o formulário português, questionário na ficha, imóvel principal antes dos matches, pontuação, todos os destinatários ativos, concorrência/reenvio, falha do fornecedor, override de destinatários, preservação de edições e bloqueio das RPCs a clientes. Não envia emails reais.

Smoke test em produção: submeter uma lead autorizada, confirmar respostas/T4/Vila Verde e imóvel de origem na ficha, verificar os destinatários e Delivered no Resend e repetir o mesmo payload/UUID para confirmar que não há segundo alerta. Uma falha de email deve manter o pedido gravado e a resposta de sucesso. Remover apenas os registos desse teste depois da validação.

## Ficheiros alterados

Endpoint `api/pedregais-inquiry.js`; worker `api/_utils/crm-lead-alerts.js`; template `api/_templates/web-lead-alert.js`; modelos `src/crm/db/schema.ts`, `src/crm/lib/schema.json`, `src/crm/lib/web-lead-types.ts`; helpers `src/crm/lib/qualification.mjs`, `src/crm/lib/records.mjs`; componente `src/crm/components/lead-qualification.tsx`; detalhe `src/crm/pages/leads/[id]/page.tsx`; migração acima; fixtures/testes `tests/fixtures/crm-database.mjs`, `tests/pedregais.test.mjs`, `tests/web-lead-hydration.test.mjs`; `package.json`, `package-lock.json`, `eslint.config.mjs`, `tsconfig.web-leads.json` e esta documentação.
