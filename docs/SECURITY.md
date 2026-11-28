# SECURITY

O cadastro usa sessões server-side com cookie `HttpOnly`, senha derivada com `scrypt` e hash de token persistido no Supabase. `SUPABASE_SERVICE_ROLE_KEY` nunca pode ser exposta ao cliente.

Resultados e pontuação devem ser gravados pelo servidor após validar a sessão e a partida. As tabelas de credenciais, sessões e scores não concedem acesso a `anon` ou `authenticated`; ranking deve ser servido por uma API server-only. Ainda faltam rate limit, recuperação de conta, verificação de identidade e hardening de produção.
