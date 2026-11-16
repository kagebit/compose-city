// Copies kage's rules.yaml (the single source of truth) and its reference test data into this
// project, and refuses anything that does not validate. Run: npm run sync
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import Ajv from 'ajv';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const kage = resolve(root, process.env.KAGE_DIR ?? '../kage');
const source = join(kage, 'rules', 'rules.yaml');

if (!existsSync(source)) {
  console.error(`sync-rules: ${source} not found. Set KAGE_DIR to the kage repository.`);
  process.exit(1);
}

const schema = JSON.parse(readFileSync(join(root, 'src/rules/rules.schema.json'), 'utf8'));
const rules = parse(readFileSync(source, 'utf8'));
const validate = new Ajv({ allErrors: true }).compile(schema);
const problems = validate(rules) ? [] : validate.errors.map((e) => `${e.instancePath || '/'} ${e.message}`);

// What JSON Schema cannot say: the same checks kage's rules.Load makes.
const ids = new Set();
for (const r of rules.rules ?? []) {
  if (ids.has(r.id)) problems.push(`${r.id}: duplicate id`);
  ids.add(r.id);
  if (!(r.severity in (rules.severities ?? {}))) problems.push(`${r.id}: unknown severity ${r.severity}`);
}
for (const r of rules.rules ?? []) {
  const excluded = r.params?.exclude_rule;
  if (excluded && !ids.has(excluded)) problems.push(`${r.id}: excludes unknown rule ${excluded}`);
}
if (problems.length) {
  console.error('sync-rules: rules.yaml is not valid:\n  ' + problems.join('\n  '));
  process.exit(1);
}

writeFileSync(join(root, 'src/rules/rules.json'), JSON.stringify(rules, null, 2) + '\n');
mkdirSync(join(root, 'test/kage'), { recursive: true });
cpSync(join(kage, 'testdata'), join(root, 'test/kage'), { recursive: true });
mkdirSync(join(root, 'src/examples'), { recursive: true });
for (const name of ['homelab', 'ai-stack', 'hardened']) {
  cpSync(join(kage, 'testdata/compose', `${name}.yml`), join(root, `src/examples/${name}.yml`));
}
console.log(`sync-rules: ${rules.rules.length} rules from ${source}`);
