// Loaded by the target's Jasmine CLI, never installed in the target.
export default class EvidenceReporter {
  private readonly specs: { name: string; status: string; failures: unknown[] }[] = [];
  specDone(result: { fullName: string; status: string; failedExpectations: unknown[] }) {
    this.specs.push({ name: result.fullName, status: result.status, failures: result.failedExpectations });
  }
  jasmineDone(result: { overallStatus: string }) {
    console.log('NIGHT_JASMINE ' + JSON.stringify({ status: result.overallStatus, specs: this.specs }));
  }
}
