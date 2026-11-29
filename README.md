# TRAÇOS 0.1.0
Nem tudo precisa estar desenhado.

## Executar no Windows / VS Code
Requer Node.js 22+. Abra a pasta tracos e execute `npm install`, depois `npm run dev:all`. Acesse o jogo em http://localhost:3000/ (ou `/game`) e o painel administrativo em http://localhost:3000/admin. `npm test` executa testes do motor. `npm run build` compila o app.

## Estado real
Protótipo local jogável com cadastro por nickname, senha derivada no servidor, sessão HttpOnly e progresso autoritativo para usuários com Supabase configurado. Catálogo de 520 conceitos em três idiomas, tutorial, dicas, histórico local, compartilhamento de texto, telemetria e Admin protegido. Sem credenciais Supabase, a experiência continua sendo uma demonstração local e não é segura para ranking. O ranking e os totais dependem da migration `0002_accounts_rankings.sql` e da service role apenas no servidor. O calendário usa `America/Sao_Paulo`, troca à meia-noite de Brasília e mantém o mesmo desenho para todos no dia; repetição futura é esperada. Não há anúncios.

## Supabase
Execute `npm run seed` para regenerar supabase/seed.sql. Aplique as migrations em ordem e depois o seed no SQL Editor de um projeto de teste. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` somente no ambiente do servidor. Os desenhos ficam em JSONB privado, inicialmente draft. Ainda faltam rate limit, recuperação de conta, verificação de identidade e hardening de produção. Não exponha schema private nem chaves privilegiadas.

## Arquitetura
apps/play (jogo público e administração em `/admin`); packages/drawing-engine, drawing-schema, game-engine, database, i18n; content/concepts e drawings; scripts; supabase; tests; docs.
