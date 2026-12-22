export const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/;

export function launchArgs(args: string[], env = process.env) {
  const [command, smoke] = args;
  if (command !== 'night:6h' && command !== 'night:30m') return args;
  if (args.length !== 2 || !uuid.test(smoke)) throw new Error(`Expected ${command} <smoke-uuid>`);
  const full = command === 'night:6h';
  env.NIGHT_TIMEOUT_MS = full ? '21600000' : '1800000';
  env.MAX_ISSUES = env.MAX_FIXES = full ? '40' : '6';
  env.FIXER = 'tirion';
  return ['night', 'all', smoke];
}
