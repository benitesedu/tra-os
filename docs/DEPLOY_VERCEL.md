# Deploy na Vercel

O projeto principal da aplicação é `apps/play`. A configuração de Vercel fica
em `apps/play/vercel.json`, para que o Next gere `.next` dentro do diretório
correto do app.

## Configuração recomendada

1. Importe `benitesedu/tra-os` na Vercel.
2. Configure **Root Directory** como `apps/play`.
3. Use o framework `Next.js`.
4. Não configure `outputDirectory`; o runtime Next.js da Vercel deve gerenciar
   as rotas server-rendered e a API.
5. O install será executado por `npm install --workspace=@tracos/play`.
6. O build será executado por `npm run build` dentro de `apps/play`.

O Admin está dentro do mesmo projeto do Play, na rota `/admin`. Use apenas um
projeto Vercel com Root Directory `apps/play` e build `npm run build`.

O Play também faz rewrite de `/game` para a tela pública `/`. A raiz `/`
continua sendo a entrada padrão para os jogadores.

## Variáveis de ambiente

Configure na Vercel as variáveis `NEXT_PUBLIC_SUPABASE_URL` (ou `SUPABASE_URL`)
e `SUPABASE_SERVICE_ROLE_KEY` como variável server-only. Nunca coloque a
service role no código do cliente. Configure também `STUDIO_ADMIN_TOKEN` como
segredo server-only.
Aplique as migrations do
diretório `supabase/migrations` no projeto Supabase antes do primeiro cadastro
e antes de usar a telemetria.
