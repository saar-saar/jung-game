import { findProblems } from '../src/content-rules.ts';
import { entries, life, sources } from './load-content.ts';

const problems = findProblems(entries, sources, life);
if (problems.length) {
  console.error(`Content check failed:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`Content check passed: ${entries.length} entries, ${Object.keys(sources).length} sources.`);
