import { describeLimits } from '../config.js';
import { join } from 'node:path';
import { overview } from '../real/overview.js';
import { simulatedPage } from '../real/report.js';
import { save } from '../tools/logger.js';
import type { Packet, Run } from '../types.js';

export function report(dir: string, run: Run, packet: Packet) {
  const lines = [
    '# Night Crew — morning report (simulation)', '',
    overview(dir, packet.completed, packet.stop ? [packet.stop] : [], true), '',
    `- Run: ${run.id}`, `- Started: ${run.started}`, `- Finished: ${new Date().toISOString()}`,
    `- ${describeLimits(run.limits)}`,
    `- Issues attempted: ${packet.completed.length}`,
    `- Baseline: \`${packet.base}\``, '',
  ];
  for (const [status, title] of [['accepted', 'Locally verified'], ['rejected', 'Rejected'], ['needs-human', 'Needs human'], ['failed', 'Failures']] as const) {
    lines.push(`## ${title}`);
    const items = packet.completed.filter(item => item.status === status);
    for (const item of items) {
      lines.push(`- [${item.id}](evidence/${item.id}.json) (\`${item.branch}\`): ${item.reason}`);
    }
    if (!items.length) lines.push('None.');
    lines.push('');
  }
  const review = packet.completed.filter(item => item.status !== 'accepted').map(item => item.id);
  lines.push('## Human review', review.length ? `Investigate ${review.join(', ')}.` : 'No rejected or failed issues.',
    ...(packet.stop ? [`Stopped: ${packet.stop}.`] : []), '',
    'Simulated issues and Fixer; real local checks. No production approval.', '',
    '- SonarQube: Not run — simulation.', '- Merge status: Nothing merged.', '');
  save(join(dir, 'morning-report.md'), lines.join('\n'));
  simulatedPage(dir, packet, lines.join('\n'));
}
