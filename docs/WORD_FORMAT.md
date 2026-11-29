# WORD FORMAT

O catálogo do Lexo fica em `content/vocabulary/`. Cada idioma possui um arquivo com 365 entradas completas. Os quatro arquivos usam o mesmo `id` para representar o mesmo conceito:

```json
[
  {
    "id": "word-horse",
    "word": "cavalo",
    "normalized": "CAVALO",
    "length": 6,
    "category": "animals",
    "translations": { "pt-BR": "cavalo", "en": "horse", "es": "caballo", "fr": "cheval" },
    "definitions": { "pt-BR": "Mamífero usado para montaria.", "en": "Mammal used for riding.", "es": "Mamífero usado para montar.", "fr": "Mammifère utilisé pour l'équitation." }
  }
]
```

A palavra do dia é escolhida no servidor usando o dia de `America/Sao_Paulo`. O conceito é selecionado pelo ID canônico e a palavra é localizada no idioma da partida. A resposta, significado e traduções só são enviados até a vitória ou o fim das seis tentativas.

O Elos usa o mesmo catálogo e escolhe dois conceitos no idioma da partida, agrupados pela quantidade de letras. Os dois conceitos do dia sempre têm o mesmo tamanho e são enviados juntos para avaliação.
