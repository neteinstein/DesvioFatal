#!/usr/bin/env node
// Gera js/questions-pensatempo.js: perguntas de História e Ciências tiradas dos geradores do
// Pensatempo (https://github.com/neteinstein/pensatempo), que fazem perguntas a partir de tabelas
// de factos já verificadas (com as respostas erradas tiradas da mesma tabela) e dizem a idade
// mínima a que cada tipo é ensinado nas escolas portuguesas.
//
// O ficheiro gerado é fixo (a semente é sempre a mesma): online, todos os dispositivos têm de ter
// exatamente as mesmas perguntas. Para o refazer:
//   node scripts/import-pensatempo-questions.mjs ../pensatempo
//
// Ano de escolaridade = idade mínima − 5 (6 anos → 1.º ano … 17 → 12.º), como em gradeForAge().
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const src = resolve(process.argv[2] || '../pensatempo');
const require = createRequire(import.meta.url);
const G = require(join(src, 'js/generators.js'));
const { QUESTIONS } = await import('../js/questions.js');

// Quantas perguntas novas de cada disciplina: com as que já havia (198 de História, 129 de Ciências) ficam 10×
const TARGET = { history: 1792, science: 1161 };
// Tipos com variantes quase infinitas (ordenar datas, contas de física…): no máximo isto de cada
const CAP = { 'mon-order': 90, 'pres-order': 60, 'ev-order': 300, 'ev-gap': 150, conv: 70, phys: 120, chem: 130,
  'chem-ph': 60, 'chem-phval': 60, 'chem-change': 80, 'el-group': 60, 'el-z': 60, 'ani-which': 80, 'disc-order': 40,
  'pl-cmp': 40, 'phys-cond': 50, atoms: 80 };
const SUBJECT = { history: 'historia', science: 'ciencias' };

let seed = 20261215;
const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

// Repetida = mesmo enunciado e mesmas opções ("Qual destes…" repete o enunciado com outras opções)
const sig = (text, opts) => (text + '|' + [...opts].sort().join('|')).toLowerCase();
const seen = new Set(QUESTIONS.map((q) => sig(q.q.trim(), q.options)));
const out = { history: [], science: [] };
const per = {};

for (const topic of ['history', 'science']) {
  // Primeiro todos os tipos finitos, depois os combinatórios até ao limite de cada um
  const gens = G.GENS.filter((g) => g.topic === topic).sort((a, b) => a.count - b.count);
  for (const g of gens) {
    const cap = CAP[g.id] ?? g.count;
    const keys = new Set();
    for (let level = 1; level <= 4; level++) {
      let misses = 0;
      while (keys.size < cap && misses < 400) {
        const q = g.make(rand, level);
        if (!q) break;
        const text = q.q.pt.trim();
        const opts = q.options.map((o) => o.pt.trim());
        if (keys.has(q.key) || seen.has(sig(text, opts)) || new Set(opts).size !== 4) { misses++; continue; }
        misses = 0;
        keys.add(q.key);
        seen.add(sig(text, opts));
        const grade = Math.max(1, Math.min(12, G.minAge(g, level) - 5));
        const right = opts[q.correct];
        out[topic].push([grade, text, right, ...opts.filter((_, k) => k !== q.correct)]);
        per[g.id] = keys.size;
      }
    }
  }
}

const rows = [];
for (const topic of ['history', 'science']) {
  let list = out[topic];
  // Mais do que o pedido: tira de forma regular (fica uma amostra de todos os tipos)
  if (list.length > TARGET[topic]) {
    const step = list.length / TARGET[topic];
    list = Array.from({ length: TARGET[topic] }, (_, k) => list[Math.floor(k * step)]);
  }
  console.log(topic, out[topic].length, '→', list.length);
  for (const r of list) rows.push([SUBJECT[topic], ...r]);
}

const esc = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const body = rows.map((r) => `  [${esc(r[0])}, ${r[1]}, ${r.slice(2).map(esc).join(', ')}],`).join('\n');
writeFileSync(new URL('../js/questions-pensatempo.js', import.meta.url), `// Gerado por scripts/import-pensatempo-questions.mjs a partir dos geradores do Pensatempo. Não editar à mão.
// Formato: [disciplina, ano, pergunta, resposta certa, errada, errada, errada]
export const PENSATEMPO = [
${body}
];
`);
console.log('total', rows.length);
if (process.env.VERBOSE) console.log(per);
