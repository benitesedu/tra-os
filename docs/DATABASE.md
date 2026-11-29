# DATABASE

As migrations em `supabase/migrations` definem conteúdo privado, perfis, autenticação por nickname, sessões de servidor e resultados de jogos.

`game_scores` é escrito somente pelo servidor com a service role. As views `profile_score_totals`, `game_score_totals`, `language_score_totals`, `national_score_totals` e `international_score_totals` calculam automaticamente as pontuações para novos jogos, idiomas e regiões sem duplicar contadores no perfil.

## Telemetria geral

`analytics_sessions` registra acessos anônimos ou autenticados. `analytics_events` é a tabela geral de eventos para todos os jogos: telas, início/abandono, tentativas, solicitações de traços/dicas, resultados e novos eventos de jogos futuros.

`content_availability` controla a publicação de cada conceito por jogo. A ausência de uma linha significa `enabled = true`, portanto todo o catálogo começa ativo; o Admin grava apenas as alterações feitas na galeria. O desafio consulta essa tabela antes de escolher o conceito do dia.

## Timeline

A Timeline do Admin é derivada da mesma lista ativa consultada pelo desafio. Ela usa o fuso `America/Sao_Paulo`, gera a agenda determinística por data e não grava respostas duplicadas em uma tabela separada. Desativar um conceito remove-o da lista ativa e recalcula a substituição para as datas exibidas e para o desafio público.

`0006_game_availability.sql` é uma migration proposta para controlar a visibilidade dos jogos da plataforma. Ela deve ser revisada e aplicada em produção separadamente; sem ela, o registro estático mantém os defaults e o Admin informa que a persistência ainda não está disponível.

Use `game_key` para separar jogos, `event_name` em formato `objeto.acao`, `screen_key` para telas e `event_data` somente para dados não sensíveis específicos do evento. Os eventos devem ser enviados pelo servidor com `request_id` para permitir idempotência/diagnóstico. Não registrar respostas, senhas, tokens, IP bruto ou texto livre vindo do usuário. As tabelas não aceitam acesso de `anon` ou `authenticated`.
