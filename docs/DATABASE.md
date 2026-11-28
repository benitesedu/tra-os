# DATABASE

As migrations em `supabase/migrations` definem conteúdo privado, perfis, autenticação por nickname, sessões de servidor e resultados de jogos.

`game_scores` é escrito somente pelo servidor com a service role. As views `profile_score_totals`, `game_score_totals`, `language_score_totals`, `national_score_totals` e `international_score_totals` calculam automaticamente as pontuações para novos jogos, idiomas e regiões sem duplicar contadores no perfil.

## Telemetria geral

`analytics_sessions` registra acessos anônimos ou autenticados. `analytics_events` é a tabela geral de eventos para todos os jogos: telas, início/abandono, tentativas, solicitações de traços/dicas, resultados e novos eventos de jogos futuros.

`content_availability` controla a publicação de cada conceito por jogo. A ausência de uma linha significa `enabled = true`, portanto todo o catálogo começa ativo; o Admin grava apenas as alterações feitas na galeria. O desafio consulta essa tabela antes de escolher o conceito do dia.

Use `game_key` para separar jogos, `event_name` em formato `objeto.acao`, `screen_key` para telas e `event_data` somente para dados não sensíveis específicos do evento. Os eventos devem ser enviados pelo servidor com `request_id` para permitir idempotência/diagnóstico. Não registrar respostas, senhas, tokens, IP bruto ou texto livre vindo do usuário. As tabelas não aceitam acesso de `anon` ou `authenticated`.
