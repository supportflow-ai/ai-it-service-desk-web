import { analyzeArchitecture, readProductionSources } from './architecture.mjs';

const warnings = [];
const errors = analyzeArchitecture(readProductionSources(), process.cwd(), warnings);
for (const warning of warnings) console.warn('Warning: ' + warning);
if (errors.length) {
  process.stderr.write(`${errors.join('\n')}\n`);
  process.exitCode = 1;
} else process.stdout.write('Architecture boundaries and dependency graph: PASS\n');
