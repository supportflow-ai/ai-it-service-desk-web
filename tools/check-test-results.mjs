import { readFileSync } from 'node:fs';

const report = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!report.success || !Number.isInteger(report.numPassedTests) || report.numPassedTests < 1
  || report.numFailedTests !== 0 || report.numFailedTestSuites !== 0) {
  throw new Error('Vitest không chạy test nào hoặc có lỗi.');
}
console.log('Số test Vitest đạt:', report.numPassedTests);
