import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'tracos-content-520', 'content');
const content = path.join(root, 'content');

for (const directory of ['concepts', 'drawings', 'training']) {
  fs.rmSync(path.join(content, directory), { recursive: true, force: true });
  fs.mkdirSync(path.join(content, directory), { recursive: true });
  fs.cpSync(path.join(source, directory), path.join(content, directory), { recursive: true });
}

const ids = fs.readdirSync(path.join(content, 'concepts'))
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.slice(0, -5))
  .sort();

for (const id of ids) {
  const concept = JSON.parse(fs.readFileSync(path.join(content, 'concepts', `${id}.json`), 'utf8'));
  const drawing = JSON.parse(fs.readFileSync(path.join(content, 'drawings', `${id}.json`), 'utf8'));
  if (concept.id !== id) throw new Error(`Invalid concept id: ${id}`);
  if (drawing.schemaVersion !== 1 || !Array.isArray(drawing.layers) || drawing.layers.length !== 5) throw new Error(`Invalid drawing: ${id}`);
  if (!concept.translations?.pt || !concept.translations?.en || !concept.translations?.es) throw new Error(`Missing translations: ${id}`);
}

const imports = [
  'import type {Drawing} from "../drawing-schema";',
  ...ids.flatMap((id, index) => [
    `import c${index} from "../../content/concepts/${id}.json"; import d${index} from "../../content/drawings/${id}.json";`,
  ]),
];
const entries = ids.map((id, index) => `{...c${index},drawing:d${index}}`);
fs.writeFileSync(path.join(root, 'packages', 'database', 'content.ts'), `${imports.join('\n')}\nexport const library: {id:string;category:string;translations:Record<string,string>;drawing:Drawing}[]=[${entries.join(',')}];\n`);
fs.writeFileSync(path.join(root, 'packages', 'database', 'content-meta.ts'), `export const CONTENT_COUNT = ${ids.length};\n`);
console.log(`Synced ${ids.length} concepts and drawings.`);
