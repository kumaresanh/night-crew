// Optional, unauthenticated integration probe; not run by npm test. No target or credential involved.
// Redirect stdout to a NEW fixture file; never include identities, source, or arbitrary response headers.
const project = 'SonarSource_sonar-scanner-npm';
async function get(path, params) {
  const url = new URL(path, 'https://sonarcloud.io/api/');
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}
const search = await get('issues/search', { componentKeys: project, resolved: 'false', ps: '500', p: '1' });
const gate = await get('qualitygates/project_status', { projectKey: project });
const issues = search.issues.map(({ key, rule, type, severity, line, component, message, textRange }) =>
  ({ key, rule, type, severity, line, component, message, textRange }));
if (issues.length !== search.paging.total || !gate.projectStatus) throw new Error('Incomplete fixture');
console.log(JSON.stringify({ project, recorded: new Date().toISOString(), search: { paging: search.paging, issues }, gate }, null, 2));
