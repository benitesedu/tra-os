# DATABASE

As migrations em `supabase/migrations` definem conteúdo privado, perfis, autenticação por nickname, sessões de servidor e resultados de jogos.

`game_scores` é escrito somente pelo servidor com a service role. As views `profile_score_totals`, `game_score_totals`, `language_score_totals`, `national_score_totals` e `international_score_totals` calculam automaticamente as pontuações para novos jogos, idiomas e regiões sem duplicar contadores no perfil.
