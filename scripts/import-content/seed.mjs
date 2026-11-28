import fs from 'node:fs';
import path from 'node:path';

const q = (value) => `'${value.replaceAll("'", "''")}'`;
const root = path.resolve('.');
const conceptsDirectory = path.join(root, 'content', 'concepts');
const drawingsDirectory = path.join(root, 'content', 'drawings');
const ids = fs.readdirSync(conceptsDirectory).filter((file) => file.endsWith('.json')).map((file) => file.slice(0, -5)).sort();
let sql = 'begin;\n';

for (const id of ids) {
  const concept = JSON.parse(fs.readFileSync(path.join(conceptsDirectory, `${id}.json`), 'utf8'));
  const drawing = JSON.parse(fs.readFileSync(path.join(drawingsDirectory, `${id}.json`), 'utf8'));
  sql += `insert into private.concepts values (${q(concept.id)},${q(concept.category || 'general')}) on conflict (id) do update set category=excluded.category;\n`;
  for (const [locale, answer] of Object.entries(concept.translations)) {
    sql += `insert into private.concept_translations(concept_id,locale,answer) values (${q(concept.id)},${q(locale)},${q(answer)}) on conflict (concept_id,locale) do update set answer=excluded.answer;\n`;
  }
  sql += `insert into private.drawings(concept_id,drawing_data) values (${q(concept.id)},${q(JSON.stringify(drawing))}::jsonb) on conflict (concept_id,version) do update set drawing_data=excluded.drawing_data;\n`;
}

fs.writeFileSync(path.join(root, 'supabase', 'seed.sql'), `${sql}commit;\n`);
