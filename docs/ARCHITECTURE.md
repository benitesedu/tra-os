# ARCHITECTURE

Monorepo npm workspaces. `apps/play` concentra a experiência pública e o Admin em `/admin`. A camada `packages/platform` registra jogos, idiomas, motores e estados comuns; `packages/database`, `drawing-engine` e `game-engine` permanecem reutilizáveis pelo Traços. O catálogo é importado estaticamente e as flags de conteúdo/jogos são controladas server-side pelo Supabase.

Traços, Lexo e o protótipo jogável do Elos usam motores separados. Lexo e Elos leem `content/vocabulary/`, têm seis tentativas e avaliação server-side; Nexos permanece como prévia até seu motor e conteúdo serem aprovados.
