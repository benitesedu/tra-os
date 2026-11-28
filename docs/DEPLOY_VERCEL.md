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

O Admin é publicado como um segundo projeto Vercel apontando para o mesmo
repositório, com Root Directory `apps/admin` e build `npm run build`. No
projeto principal do Play, configure `ADMIN_APP_URL` com a URL desse segundo
deploy, por exemplo `https://gametraits-admin.vercel.app`. O Play faz o proxy
de `/admin` para esse app, então o acesso público fica em
`https://gametraits.vercel.app/admin`.

O Play também faz rewrite de `/game` para a tela pública `/`. A raiz `/`
continua sendo a entrada padrão para os jogadores.

## Variáveis de ambiente

Configure na Vercel as variáveis `NEXT_PUBLIC_SUPABASE_URL` (ou `SUPABASE_URL`)
e `SUPABASE_SERVICE_ROLE_KEY` como variável server-only. Nunca coloque a
service role no código do cliente. No projeto Play configure `ADMIN_APP_URL`.
No projeto Admin configure também `STUDIO_ADMIN_TOKEN` como segredo server-only.
Aplique as migrations do
diretório `supabase/migrations` no projeto Supabase antes do primeiro cadastro
e antes de usar a telemetria.
