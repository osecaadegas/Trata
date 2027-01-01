# CRM Trata integrado

O CRM fornecido em `custom-real-estate-crm-development.zip` foi adaptado para o website React/Vite existente, em `src/crm`, com acesso em `/crm`. Não foi introduzido um segundo servidor Next.js nem importada a base de demonstração.

## Estado da implementação

- 16 ecrãs: dashboard, leads, detalhe de lead, imóveis, detalhe de imóvel, pipeline, agenda, tarefas, visitas, comunicações, documentos, campanhas, avaliações, equipa, relatórios e definições.
- CRUD real no Supabase, pesquisa, filtros, exportação CSV e carregamento de documentos privados.
- Acesso com as contas Google/Supabase do website. Vendedores e administradores acedem ao CRM; equipa e definições são geridas por administradores.
- Atribuir funções de acesso continua a ser feito em `/user-management`. Um perfil comercial criado em Equipa não cria uma conta de autenticação, e a sua função comercial não concede permissões ao website.
- Os formulários públicos existentes continuam a guardar em `messages` e `inquiries`; triggers importam os pedidos para o CRM na mesma transação.
- Avaliações do formulário de contacto incluem os dados estruturados do imóvel. Erros de gravação deixam de ser apresentados como sucesso e preservam os dados preenchidos.
- Novos leads criam uma tarefa de primeiro contacto e uma notificação interna. O prazo e a atribuição automática são configuráveis nas definições.
- Pedidos sobre imóveis criam negócios relacionados. Etapas do pipeline atualizam lead, probabilidade, comissão prevista e estado do imóvel quando aplicável.
- Visitas criam atividades na agenda; reagendar ou cancelar atualiza a atividade. Concluir uma visita cria apenas um follow-up e avança o negócio para proposta quando aplicável.
- Imóveis do website e do CRM partilham o mesmo UUID e sincronizam os campos comuns nos dois sentidos. Angariações não são publicadas; imóveis suspensos ficam ocultos ao público.
- Documentos são guardados no bucket privado `crm-documents`, com acesso da equipa e URLs temporários de 60 segundos. Limite de 20 MB.
- Os dados são atualizados depois de cada alteração, ao regressar à janela e a cada 60 segundos.

## Supabase

Projeto: `Trata` (`qguujdzlzvdrfhgvvcjv`).

Migração **já aplicada**: `supabase/migrations/20261222144013_integrate_trata_crm.sql`. O nome local está alinhado com o histórico remoto. Não executar novamente a migração no mesmo projeto, nem executar os scripts históricos de demonstração ou de reposição da base de dados.

A migração acrescentou as 12 tabelas `crm_*`, índices, relações, validações, políticas RLS, triggers de integração e o bucket privado. Importou 18 imóveis, 5 perfis da equipa e os 6 pedidos de contacto existentes, agrupados em 4 contactos e 3 negócios. Não foram apagados nem substituídos os dados do website.

As decisões de acesso são tomadas no PostgreSQL a partir de `public.users.role`. Dados de utilizador, localStorage e funções comerciais não são usados para conceder acesso. Existe uma proteção adicional para impedir que clientes alterem a própria função para administrador ou vendedor.

As funções internas com privilégios elevados estão no schema não exposto `private`, com `search_path` fixo e execução revogada aos clientes. A função pública `crm_access` usa os privilégios do chamador. Todas as tabelas públicas novas têm RLS.

## Configuração e execução local

Usar as variáveis públicas existentes do website:

```dotenv
VITE_SUPABASE_URL=https://qguujdzlzvdrfhgvvcjv.supabase.co
VITE_SUPABASE_ANON_KEY=<chave anon pública do projeto>
VITE_API_URL=https://www.trataimobiliaria.pt
```

A chave anon é usada por compatibilidade com os pedidos REST existentes. Nunca colocar uma chave `service_role`, credenciais de portais ou tokens privados em variáveis `VITE_*`.

```sh
npm ci
npm test
npm run build
npm run dev
```

Abrir `http://localhost:3000/crm`. O menu de gestão do website inclui a entrada CRM Trata para os colaboradores.

## Validações efetuadas

- Compilação Vite de produção.
- Testes PostgreSQL locais com a migração real: captura de formulários, avaliações, tarefas, visitas, pipeline, sincronização de imóveis, isolamento de clientes, proteção de funções e validação de dados.
- Renderização dos 16 ecrãs com registos relacionados; estados vazios e conversão de dados dos formulários.
- Exportação CSV com escape de fórmulas, aspas e quebras de linha.
- Regressão do endpoint de pedidos de informação existente.
- Teste transacional no Supabase real para captura pública, avaliação, follow-up, isolamento de clientes e acesso administrativo. Todas as gravações de teste foram revertidas.
- API real: listagem pública de imóveis responde 200; tabelas privadas e função de acesso do CRM recusam pedidos anónimos com 401.
- Verificação de segurança Supabase: não foram reportados avisos sobre as novas tabelas ou funções do CRM. Há avisos existentes noutras funções públicas e nas definições de autenticação; não foram alterados nesta integração.

A automação visual do navegador não iniciou devido a um erro do ambiente Windows. A renderização e a compilação foram verificadas automaticamente; não foi efetuado login visual numa conta real.

## Publicação e serviços externos

A alteração do Supabase está ativa. A interface é publicada pelo projeto Vercel existente a partir de `osecaadegas/Trata`. A branch `main` está ligada ao deploy do website; as alterações do CRM são publicadas por uma branch de integração e pull request. Depois do deploy, aceder a `/crm` com uma conta da equipa.

O ficheiro `Trata-CRM-alteracoes.zip` contém os ficheiros novos e alterados para aplicar sobre o repositório existente. Não inclui dependências, ficheiros `.env`, chaves privadas ou os ficheiros temporários usados na adaptação.

Na Vercel manter o comando `npm run build`, saída `dist` e as variáveis de ambiente existentes. O rewrite SPA já existente suporta `/crm` e subpáginas.

A ligação dos formulários, dos imóveis e das contas do website ao Supabase está implementada. Idealista, Imovirtual, Supercasa, Casa Sapo, Meta Ads e Google Ads continuam identificados como **Por configurar**: a importação/publicação nesses serviços exige credenciais, permissões e os contratos/API de cada fornecedor. Não foram simuladas ligações externas nem inseridas credenciais no frontend.

O módulo Comunicações regista o histórico e não envia mensagens por e-mail, SMS ou WhatsApp. O módulo Campanhas permite registar custos/resultados e relacionar contactos com campanhas. O envio existente de notificações de pedidos de imóveis mantém o endpoint e o fornecedor originais.

## Projetos e Pica Ponto

- `/crm/projetos` e `/crm/ponto` só aparecem a administradores e à função `administrativo` (`crm_access().obras`).
- `/pica-ponto` é uma página separada (`pica-ponto.html`, `src/ponto`), instalável no telemóvel. O trabalhador entra com Google, pede acesso e fica com a função `trabalhador` depois de aprovado.
- As horas calculam-se sempre na base de dados (funções `ponto_*`). As picagens nunca se alteram: corrigem-se com acertos, que têm autor e motivo.
- O trabalhador escolhe a obra ao entrar; aparecem-lhe todas as que estão `em_curso`. `ponto_assignments` está sem uso.
- A localização é um único ponto, pedido ao carregar num botão. Com `crm_settings.pica_ponto.gps` ligado, longe da obra não se marca entrada nem regresso da pausa; pausa e saída passam sempre. Sem sinal ou sem autorização, a picagem é aceite e fica por confirmar.
- `guardar_coordenadas: false` compara a distância só no telemóvel; `true` guarda também o ponto exato, apagado ao fim de `guardar_coordenadas_dias`.
- As regras vêm de `private.ponto_rules`. O trabalhador assina com o dedo cada versão do texto; `ponto_signatures` guarda o texto, a pessoa, a hora e o desenho, e não se altera. Mudar o texto ou o modo de localização pede nova assinatura a todos.
- Sem rede, a picagem fica numa fila no telemóvel e é enviada mais tarde com o mesmo identificador.
- Ordem de publicação: primeiro as migrações `20270101004821`, `20270101004936`, `20270101005945`, `20270101010214`, `20270101011545`, `20270101012316` e `20270101012317`, depois o site. Entre as duas coisas, a lista de contas da gestão de utilizadores fica incompleta.
