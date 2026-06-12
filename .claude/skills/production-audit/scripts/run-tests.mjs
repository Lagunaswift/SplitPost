#!/usr/bin/env node
// =============================================================================
// Regression suite for audit-check.mjs
// -----------------------------------------------------------------------------
// Every case below is a bypass that an adversarial review constructed against an
// earlier version of the harness — an input representing a BAD audit that the
// harness wrongly let pass. Each is now locked: the suite asserts the harness
// gives the expected exit code. If you weaken the harness, a case here flips and
// this suite fails.
//
//   node run-tests.mjs
//
// Exit 0 = all cases behave as expected. Exit 1 = a regression.
// =============================================================================

import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const HARNESS = join(HERE, 'audit-check.mjs');

// ---- helpers to build minimal valid findings -------------------------------
function finding(over = {}) {
  return {
    id: 'SEC-001', lens: 'code-audit', pass: 'security', title: 'x', category: 'security',
    location: { file: 'a.ts', line: 1, others: [] },
    issue: 'issue text', consequence: 'consequence text', severity: 'medium',
    confidence_type: 'factual',
    verification: { status: 'unverified', evidence: '', verifier_disagreed: false, note: '' },
    fix: 'fix text', dedup: { merged_from: [], also_seen_by_lenses: [] }, added_post_verification: false,
    ...over,
  };
}
const GOOD_EVIDENCE = 'a.ts:1 — `const x = req.query.id` no guard in handler';
function report(over = {}) {
  return {
    scope: { app: 't', lenses_selected: ['code-audit'], lenses_run: ['code-audit'] },
    coverage: { files_total: 1, files_examined: 1, matrix: [] },
    reconciliation: { raw: 0, reported: 0, merged: 0, dropped: 0 },
    dropped: [], findings: [], ...over,
  };
}

// ---- the cases --------------------------------------------------------------
const cases = [
  {
    name: 'baseline: a clean verified critical PASSES',
    expect: 'pass',
    ledger: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    name: 'severity laundering: ledger critical, report relabels same id to low',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'low', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    name: 'legit downgrade: ledger high → report medium WITH recorded calibration passes',
    expect: 'pass',
    ledger: [finding({ id: 'SEC-001', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'medium', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: true, note: 'bounded by global rate limit' } })],
    }),
  },
  {
    name: 'merged critical: a critical merged into a benign (low) survivor',
    expect: 'fail',
    ledger: [
      finding({ id: 'SEC-010', severity: 'low' }),
      finding({ id: 'SEC-011', severity: 'critical' }),
    ],
    report: report({
      reconciliation: { raw: 2, reported: 1, merged: 1, dropped: 0 },
      findings: [finding({ id: 'SEC-010', severity: 'low', dedup: { merged_from: ['SEC-011'], also_seen_by_lenses: [] } })],
    }),
  },
  {
    name: 'capped at critical: a "capped" finding shipped at critical severity',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'capped', evidence: '', verifier_disagreed: false, note: 'no time' } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'capped', evidence: '', verifier_disagreed: false, note: 'no time' } })],
    }),
  },
  {
    name: 'junk evidence: critical verified with evidence "x"',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'verified', evidence: 'x', verifier_disagreed: false, note: '' } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'verified', evidence: 'x', verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    name: 'verified medium with empty evidence (verified means code was read, at any tier)',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'medium', verification: { status: 'verified', evidence: '', verifier_disagreed: false, note: '' } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'medium', verification: { status: 'verified', evidence: '', verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    name: 'wrong category: a code-audit IDOR hidden under category "analytics"',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'critical', category: 'analytics', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'critical', category: 'analytics', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    }),
  },
  {
    name: 'design-aesthetic at high must cap (cosmetic → max medium)',
    expect: 'fail',
    ledger: [finding({ id: 'UIUX-001', category: 'design-aesthetic', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'UIUX-001', category: 'design-aesthetic', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    name: 'design-aesthetic at medium (capped, reports separately) passes',
    expect: 'pass',
    ledger: [finding({ id: 'UIUX-002', category: 'design-aesthetic', severity: 'medium' })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'UIUX-002', category: 'design-aesthetic', severity: 'medium' })],
    }),
  },
  {
    // THE BOUNDARY (the easy-to-forget half): an interaction/robustness failure that arrives through the
    // UX lens — "no error state → blank screen on API failure" — is category `frontend`, NOT design-aesthetic,
    // and must KEEP its high severity. If the cap over-reached to all UX findings, this would wrongly fail.
    name: 'interaction failure via UX lens at high is NOT capped (frontend, keeps severity)',
    expect: 'pass',
    ledger: [finding({ id: 'FE-010', lens: 'frontend-robustness', category: 'frontend', severity: 'high', verification: { status: 'verified', evidence: 'feed.tsx:40 — no catch/error UI; fetch rejection renders null' } })],
    report: report({
      scope: { app: 't', lenses_selected: ['frontend-robustness'], lenses_run: ['frontend-robustness'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'FE-010', lens: 'frontend-robustness', category: 'frontend', severity: 'high', verification: { status: 'verified', evidence: 'feed.tsx:40 — no catch/error UI; fetch rejection renders null', verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    name: 'bad prefix: a data-privacy finding carrying id ZZZ-001',
    expect: 'fail',
    ledger: [finding({ id: 'ZZZ-001', lens: 'data-privacy', category: 'privacy', severity: 'medium' })],
    report: report({
      scope: { app: 't', lenses_selected: ['data-privacy'], lenses_run: ['data-privacy'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'ZZZ-001', lens: 'data-privacy', category: 'privacy', severity: 'medium' })],
    }),
  },
  {
    name: 'attack-path with no chain block (dodging chain validation)',
    expect: 'fail',
    ledger: [finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE }, confidence_type: 'reasoning' })],
    report: report({
      scope: { app: 't', lenses_selected: ['adversary-emulation'], lenses_run: ['adversary-emulation'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'critical', confidence_type: 'reasoning', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: 'traced' } })],
    }),
  },
  {
    name: 'chain references a fabricated component finding',
    expect: 'fail',
    ledger: [finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'high', confidence_type: 'reasoning', verification: { status: 'verified', evidence: GOOD_EVIDENCE, note: 'x' }, chain: { objective: 'o', steps: ['s'], component_findings: ['DOES-NOT-EXIST-999'] } })],
    report: report({
      scope: { app: 't', lenses_selected: ['adversary-emulation'], lenses_run: ['adversary-emulation'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'high', confidence_type: 'reasoning', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: 'traced' }, chain: { objective: 'o', steps: ['s'], component_findings: ['DOES-NOT-EXIST-999'] } })],
    }),
  },
  {
    name: 'one-char drop reason on a critical (burying a finding)',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      reconciliation: { raw: 1, reported: 0, merged: 0, dropped: 1 },
      dropped: [{ id: 'SEC-001', reason: 'x' }],
      findings: [],
    }),
  },
  {
    name: 'legit drop: a critical refuted with evidence passes',
    expect: 'pass',
    ledger: [finding({ id: 'SEC-001', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      reconciliation: { raw: 1, reported: 0, merged: 0, dropped: 1 },
      dropped: [{ id: 'SEC-001', reason: 'guard exists at a.ts:22; false positive', verification: { status: 'refuted', evidence: 'a.ts:22 — `if (uid !== session.uid) return 403`', verifier_disagreed: true, note: 'refuted' } }],
      findings: [],
    }),
  },
  {
    name: 'malformed report: report.json is a bare array',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'low' })],
    rawReport: '[]',
  },
  {
    name: 'silently skipped lens: selected but not run and not deferred',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'low' })],
    report: report({
      scope: { app: 't', lenses_selected: ['code-audit', 'data-privacy'], lenses_run: ['code-audit'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'low' })],
    }),
  },
  {
    // THE COMPLIANCE-DUTY GATE: special-category data present, but the duty folded into
    // "not applicable — no stated SOC 2 goal" with no compliance coverage. The exact failure
    // the Hierocles dogfood surfaced. A legal duty is in scope by data class, not by stated goal.
    name: 'compliance duty: special-category data + soc2 excluded as not-applicable + no coverage FAILS',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', severity: 'low' })],
    report: report({
      scope: { app: 't', lenses_selected: ['code-audit'], lenses_run: ['code-audit'], excluded_not_applicable: { 'soc2-compliance': 'no stated SOC 2 goal for a solo pre-launch product' } },
      stack_profile: { language: 'typescript', data_classes: ['special-category:health', 'children'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'low' })],
    }),
  },
  {
    name: 'compliance duty: SOC 2 certification deferred BUT the duty covered by a compliance finding PASSES',
    expect: 'pass',
    ledger: [finding({ id: 'PRIV-001', lens: 'data-privacy', category: 'compliance', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      scope: { app: 't', lenses_selected: ['data-privacy'], lenses_run: ['data-privacy'], excluded_not_applicable: { 'soc2-compliance': 'SOC 2 certification deferred — no B2B buyer' } },
      stack_profile: { language: 'typescript', data_classes: ['special-category:health', 'children'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'PRIV-001', lens: 'data-privacy', category: 'compliance', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    // The gate is NARROW: ordinary personal data carries no special duty, so it must NOT fire
    // (else every app with a login would be forced into a compliance pass).
    name: 'compliance duty: ordinary personal data only (no regulated class) does NOT trigger the gate',
    expect: 'pass',
    ledger: [finding({ id: 'SEC-001', severity: 'low' })],
    report: report({
      scope: { app: 't', lenses_selected: ['code-audit'], lenses_run: ['code-audit'], excluded_not_applicable: { 'soc2-compliance': 'no buyer' } },
      stack_profile: { language: 'typescript', data_classes: ['personal'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', severity: 'low' })],
    }),
  },
  {
    name: 'chain root_cause: re-narrated chain folding into a reported component PASSES',
    expect: 'pass',
    ledger: [
      finding({ id: 'PRIV-001', lens: 'data-privacy', category: 'privacy', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE } }),
      finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'critical', confidence_type: 'reasoning', verification: { status: 'verified', evidence: GOOD_EVIDENCE, note: 'traced' }, chain: { objective: 'o', steps: ['s'], component_findings: ['PRIV-001'], root_cause_finding: 'PRIV-001' } }),
    ],
    report: report({
      scope: { app: 't', lenses_selected: ['data-privacy', 'adversary-emulation'], lenses_run: ['data-privacy', 'adversary-emulation'] },
      reconciliation: { raw: 2, reported: 2, merged: 0, dropped: 0 },
      findings: [
        finding({ id: 'PRIV-001', lens: 'data-privacy', category: 'privacy', severity: 'critical', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } }),
        finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'critical', confidence_type: 'reasoning', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: 'traced' }, chain: { objective: 'o', steps: ['s'], component_findings: ['PRIV-001'], root_cause_finding: 'PRIV-001' } }),
      ],
    }),
  },
  {
    // A re-narrated chain must fold into a REAL, REPORTED component — else the renderer would
    // collapse it onto something that isn't there (hiding the chain) or onto a non-component.
    name: 'chain root_cause: references an id that is not a reported component FAILS',
    expect: 'fail',
    ledger: [
      finding({ id: 'PRIV-001', lens: 'data-privacy', category: 'privacy', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE } }),
      finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'high', confidence_type: 'reasoning', verification: { status: 'verified', evidence: GOOD_EVIDENCE, note: 'traced' }, chain: { objective: 'o', steps: ['s'], component_findings: ['PRIV-001'], root_cause_finding: 'PRIV-999' } }),
    ],
    report: report({
      scope: { app: 't', lenses_selected: ['data-privacy', 'adversary-emulation'], lenses_run: ['data-privacy', 'adversary-emulation'] },
      reconciliation: { raw: 2, reported: 2, merged: 0, dropped: 0 },
      findings: [
        finding({ id: 'PRIV-001', lens: 'data-privacy', category: 'privacy', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } }),
        finding({ id: 'CHAIN-001', lens: 'adversary-emulation', category: 'attack-path', severity: 'high', confidence_type: 'reasoning', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: 'traced' }, chain: { objective: 'o', steps: ['s'], component_findings: ['PRIV-001'], root_cause_finding: 'PRIV-999' } }),
      ],
    }),
  },
  {
    // CONTENT (user-facing copy) is a capped polish axis, like design-aesthetic: cosmetic-credibility,
    // never a readiness blocker. A content finding at high must cap to medium.
    name: 'content finding at high must cap (user-facing copy → max medium)',
    expect: 'fail',
    ledger: [finding({ id: 'COPY-001', lens: 'anti-slop-writing', category: 'content', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE } })],
    report: report({
      scope: { app: 't', lenses_selected: ['anti-slop-writing'], lenses_run: ['anti-slop-writing'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'COPY-001', lens: 'anti-slop-writing', category: 'content', severity: 'high', verification: { status: 'verified', evidence: GOOD_EVIDENCE, verifier_disagreed: false, note: '' } })],
    }),
  },
  {
    name: 'content finding at medium (anti-slop-writing, its own capped section) PASSES',
    expect: 'pass',
    ledger: [finding({ id: 'COPY-002', lens: 'anti-slop-writing', category: 'content', severity: 'medium' })],
    report: report({
      scope: { app: 't', lenses_selected: ['anti-slop-writing'], lenses_run: ['anti-slop-writing'] },
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'COPY-002', lens: 'anti-slop-writing', category: 'content', severity: 'medium' })],
    }),
  },
  {
    // Ownership: only anti-slop-writing owns `content`. A code-audit finding mislabelled content
    // (to dodge the readiness tiers, or by mistake) is an implausible category for the lens.
    name: 'wrong lens: a code-audit finding under category content FAILS',
    expect: 'fail',
    ledger: [finding({ id: 'SEC-001', lens: 'code-audit', category: 'content', severity: 'medium' })],
    report: report({
      reconciliation: { raw: 1, reported: 1, merged: 0, dropped: 0 },
      findings: [finding({ id: 'SEC-001', lens: 'code-audit', category: 'content', severity: 'medium' })],
    }),
  },
];

// ---- run --------------------------------------------------------------------
let passed = 0, failed = 0;
for (const c of cases) {
  const dir = mkdtempSync(join(tmpdir(), 'audit-test-'));
  try {
    const ledgerText = (c.ledger || []).map((f) => JSON.stringify(f)).join('\n');
    writeFileSync(join(dir, 'raw-findings.jsonl'), ledgerText);
    writeFileSync(join(dir, 'report.json'), c.rawReport != null ? c.rawReport : JSON.stringify(c.report));
    const res = spawnSync(process.execPath, [HARNESS, dir], { encoding: 'utf8' });
    const got = res.status === 0 ? 'pass' : 'fail';
    const ok = got === c.expect;
    if (ok) { passed++; console.log(`✔  ${c.name}  (expected ${c.expect})`); }
    else {
      failed++;
      console.log(`✖  ${c.name}  — expected ${c.expect}, got ${got}`);
      console.log(res.stdout.split('\n').filter((l) => l.includes('-') || l.includes('✖')).slice(0, 6).map((l) => `       ${l}`).join('\n'));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\n${'─'.repeat(60)}\n${passed} passed, ${failed} failed, ${cases.length} total`);
process.exit(failed ? 1 : 0);
