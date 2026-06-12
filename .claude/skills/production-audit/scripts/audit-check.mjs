#!/usr/bin/env node
// =============================================================================
// production-audit integrity harness
// -----------------------------------------------------------------------------
// Validates an audit's raw-findings ledger + final report against the invariants
// that make the audit trustworthy. This is the forcing function: the rules in
// verification-and-severity.md, finding-schema.md, and report-format.md stop
// being things an agent can *claim* to have followed and become things a script
// *checks*.
//
// Pure Node, zero dependencies. Runs in any repo with Node 16+.
//
// Usage:
//   node audit-check.mjs <audit-dir>
//   node audit-check.mjs --ledger <path.jsonl> --report <path.json>
//
//   <audit-dir> must contain:
//     raw-findings.jsonl   one finding JSON per line (the pre-merge raw set)
//     report.json          { scope, coverage, reconciliation, findings:[...], dropped:[...] }
//
// Exit codes:
//   0  all hard invariants hold (warnings may still print)
//   1  at least one hard FAILURE — the audit is NOT trustworthy as-is
//   2  bad input / could not run
// =============================================================================

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const LENSES = new Set([
  'code-audit', 'ai-saas-security', 'scaling-audit', 'release-and-ops', 'data-privacy',
  'frontend-robustness', 'performance', 'accessibility',
  'email-deliverability', 'soc2-compliance', 'adversary-emulation', 'seo-discoverability',
  'mobile-and-responsive', 'analytics-and-instrumentation', 'internationalisation', 'anti-slop-writing',
]);
const CATEGORIES = new Set([
  'security', 'correctness', 'scaling', 'ops', 'privacy', 'performance', 'accessibility',
  'email', 'frontend', 'seo', 'mobile', 'analytics', 'i18n', 'compliance', 'attack-path', 'design-aesthetic', 'content',
]);
const SEVERITIES = ['info', 'low', 'medium', 'high', 'critical'];
const SEV_RANK = Object.fromEntries(SEVERITIES.map((s, i) => [s, i]));
const CONFIDENCE = new Set(['factual', 'reasoning']);
const VSTATUS = new Set(['unverified', 'verified', 'refuted', 'capped']);
const ID_RE = /^[A-Z0-9]+-\d{3,}$/;
// "Real evidence" must reference code: a file:line, or a backtick-quoted span.
const EVIDENCE_LOC = /[\w./\\-]+:\d+/;
const EVIDENCE_CODE = /`[^`]+`/;

// Which categories each lens may legitimately own (primary dimension). A finding
// whose category falls outside its lens's set is a mis-binning — the channel an
// adversary used to hide a critical IDOR under category "analytics".
const LENS_CATEGORIES = {
  'code-audit': ['security', 'correctness', 'frontend', 'performance', 'design-aesthetic'],
  'ai-saas-security': ['security', 'privacy'],
  'scaling-audit': ['scaling', 'ops', 'performance', 'correctness'],
  'release-and-ops': ['ops', 'security'],
  'data-privacy': ['privacy', 'compliance', 'security'],
  'frontend-robustness': ['frontend', 'correctness', 'accessibility'],
  'performance': ['performance'],
  'accessibility': ['accessibility', 'frontend'],
  'email-deliverability': ['email', 'ops'],
  'soc2-compliance': ['compliance', 'security', 'privacy'],
  'adversary-emulation': ['attack-path', 'security'],
  'seo-discoverability': ['seo'],
  'mobile-and-responsive': ['mobile', 'frontend', 'accessibility'],
  'analytics-and-instrumentation': ['analytics', 'privacy'],
  'internationalisation': ['i18n'],
  'anti-slop-writing': ['content'],
};
// Which id prefixes each lens may use (from finding-schema.md's prefix table).
const LENS_PREFIXES = {
  'code-audit': ['SEC', 'COR', 'DBG', 'TST', 'STR', 'UIUX'],
  'ai-saas-security': ['AI'],
  'scaling-audit': ['SCALE'],
  'release-and-ops': ['OPS'],
  'data-privacy': ['PRIV'],
  'frontend-robustness': ['FE'],
  'performance': ['PERF'],
  'accessibility': ['A11Y'],
  'email-deliverability': ['EMAIL'],
  'soc2-compliance': ['SOC2'],
  'adversary-emulation': ['CHAIN'],
  'seo-discoverability': ['SEO'],
  'mobile-and-responsive': ['MOB'],
  'analytics-and-instrumentation': ['ANL'],
  'internationalisation': ['I18N'],
  'anti-slop-writing': ['COPY'],
};

const failures = [];
const warnings = [];
const fail = (m) => failures.push(m);
const warn = (m) => warnings.push(m);
const prefixOf = (id) => (typeof id === 'string' ? id.replace(/-\d+$/, '') : '');
const hasRealEvidence = (e) =>
  typeof e === 'string' && e.trim().length >= 12 && (EVIDENCE_LOC.test(e) || EVIDENCE_CODE.test(e));

// ---- arg parsing ------------------------------------------------------------
function parseArgs(argv) {
  const a = argv.slice(2);
  if (a.length === 0) return null;
  if (a[0] === '--ledger' || a[0] === '--report') {
    const out = {};
    for (let i = 0; i < a.length; i += 2) {
      if (a[i] === '--ledger') out.ledger = a[i + 1];
      else if (a[i] === '--report') out.report = a[i + 1];
    }
    return out;
  }
  const dir = a[0];
  return { ledger: join(dir, 'raw-findings.jsonl'), report: join(dir, 'report.json') };
}

function readLedger(path) {
  if (!existsSync(path)) { fail(`ledger not found: ${path}`); return []; }
  const lines = readFileSync(path, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
  const out = [];
  lines.forEach((line, i) => {
    try { out.push(JSON.parse(line)); }
    catch { fail(`ledger line ${i + 1}: not valid JSON`); }
  });
  return out;
}

function readReport(path) {
  if (!existsSync(path)) { fail(`report not found: ${path}`); return null; }
  let parsed;
  try { parsed = JSON.parse(readFileSync(path, 'utf8')); }
  catch (e) { fail(`report.json: not valid JSON (${e.message})`); return null; }
  // INVARIANT 0: report must be a well-formed object, not an array or scalar.
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    fail('report.json must be a JSON object with findings/dropped/reconciliation keys (got array or scalar)');
    return null;
  }
  if (!Array.isArray(parsed.findings)) fail('report.json: "findings" must be an array');
  if (!Array.isArray(parsed.dropped)) fail('report.json: "dropped" must be an array');
  if (!parsed.reconciliation || typeof parsed.reconciliation !== 'object') fail('report.json: "reconciliation" object missing');
  return parsed;
}

// ---- INVARIANT 1: schema conformance ---------------------------------------
function checkSchema(f, where) {
  const id = f && f.id ? f.id : '<no id>';
  const tag = `${where} ${id}`;
  if (!f || typeof f !== 'object') { fail(`${where}: finding is not an object`); return; }
  if (!ID_RE.test(f.id || '')) fail(`${tag}: id must match <PREFIX>-<3+digits>`);
  if (!LENSES.has(f.lens)) fail(`${tag}: lens "${f.lens}" not a known lens`);
  if (!CATEGORIES.has(f.category)) fail(`${tag}: category "${f.category}" invalid`);
  if (!SEV_RANK.hasOwnProperty(f.severity)) fail(`${tag}: severity "${f.severity}" invalid`);
  if (!CONFIDENCE.has(f.confidence_type)) fail(`${tag}: confidence_type "${f.confidence_type}" invalid`);
  for (const k of ['title', 'issue', 'consequence', 'fix']) {
    if (typeof f[k] !== 'string' || !f[k].trim()) fail(`${tag}: "${k}" missing or empty`);
  }
  // location
  if (!f.location || typeof f.location !== 'object') fail(`${tag}: location missing`);
  else {
    if (typeof f.location.file !== 'string' || !f.location.file.trim()) fail(`${tag}: location.file missing`);
    if (f.location.line != null && !Number.isInteger(f.location.line)) fail(`${tag}: location.line must be an integer or null`);
    if (f.location.others != null && !Array.isArray(f.location.others)) fail(`${tag}: location.others must be an array`);
  }
  // verification block
  if (!f.verification || typeof f.verification !== 'object') fail(`${tag}: verification block missing`);
  else if (!VSTATUS.has(f.verification.status)) fail(`${tag}: verification.status "${f.verification?.status}" invalid`);
  // id prefix must belong to the owning lens (provenance is traceable)
  if (LENSES.has(f.lens) && ID_RE.test(f.id || '')) {
    const allowed = LENS_PREFIXES[f.lens] || [];
    if (!allowed.includes(prefixOf(f.id))) {
      fail(`${tag}: id prefix "${prefixOf(f.id)}" is not one of lens ${f.lens}'s prefixes [${allowed.join(', ')}]`);
    }
  }
  // category must be plausible for the owning lens (no hiding a critical under a benign dimension)
  if (LENSES.has(f.lens) && CATEGORIES.has(f.category)) {
    const allowedCats = LENS_CATEGORIES[f.lens] || [];
    if (!allowedCats.includes(f.category)) {
      fail(`${tag}: category "${f.category}" is implausible for lens ${f.lens} (allowed: ${allowedCats.join(', ')})`);
    }
  }
}

// ---- INVARIANT 2: severity cannot exceed verification ----------------------
function checkSeverityVerification(f, where = 'report') {
  const v = f.verification || {};
  const isHigh = f.severity === 'critical' || f.severity === 'high';
  // design-aesthetic (visual/polish) and content (user-facing copy quality) are product-credibility axes,
  // not readiness blockers — both hard-capped at medium. NOTE: this caps ONLY purely-aesthetic / purely-copy
  // findings. Interaction/robustness failures (frontend / accessibility) and copy that causes a real failure
  // (misleading legal text → compliance, wrong instructions → correctness) must be categorised by consequence,
  // NOT design-aesthetic/content, so they keep their real high/critical.
  if (f.category === 'design-aesthetic' && isHigh) {
    fail(`${f.id}: design-aesthetic finding at ${f.severity} — visual/polish caps at medium/low/info. If this is really an interaction/robustness failure (broken state, no confirm, keyboard trap), recategorise it as frontend/accessibility so it keeps its severity.`);
  }
  if (f.category === 'content' && isHigh) {
    fail(`${f.id}: content finding at ${f.severity} — user-facing copy quality caps at medium/low/info. If the copy causes a real failure (misleading legal disclaimer, instructions that lose data, an error message that breaks a flow), recategorise it by consequence (compliance/correctness/frontend) so it keeps its severity.`);
  }
  // "verified" means code was read — demand real evidence AT ANY severity.
  if (v.status === 'verified' && !hasRealEvidence(v.evidence)) {
    fail(`${f.id}: marked verified but evidence is not real (needs a file:line or backtick code span, ≥12 chars) — quote what you read`);
  }
  // "capped" can never sit at critical/high (it means "couldn't verify, dropped to medium").
  if (v.status === 'capped' && isHigh) {
    fail(`${f.id}: ${f.severity} with verification.status="capped" — capped findings cap at medium/low/info, never high/critical`);
  }
  // critical/high must be verified-with-evidence or capped (and capped already failed above if high).
  if (isHigh && v.status !== 'verified' && v.status !== 'capped') {
    fail(`${f.id}: ${f.severity} severity with verification.status="${v.status}" — must be verified (with evidence) or capped at medium`);
  }
  // reasoning-typed crit/high must carry a note (the inference must be stated) and is surfaced for human confirmation.
  if (isHigh && f.confidence_type === 'reasoning') {
    if (!v.note || !String(v.note).trim()) fail(`${f.id}: reasoning-typed ${f.severity} must carry a verification.note tracing the inference`);
    warn(`${f.id}: reasoning-typed ${f.severity} — a consequence-chain inference; confirm against the code before acting`);
  }
}

// ---- INVARIANT 3: post-verification honesty --------------------------------
function checkPostVerification(f) {
  if (f.added_post_verification === true && (f.severity === 'critical' || f.severity === 'high')) {
    const v = f.verification || {};
    if (v.status !== 'verified') {
      fail(`${f.id}: added_post_verification finding at ${f.severity} but not re-verified — cap at medium or route back through Stage 4`);
    }
  }
}

// ---- INVARIANT 4: reconciliation — no finding silently lost ----------------
function checkReconciliation(ledger, report, ledgerById) {
  if (!report) return;
  const reported = new Set((report.findings || []).map((f) => f.id));
  const mergedAway = new Set();
  for (const f of report.findings || []) {
    for (const m of (f.dedup && f.dedup.merged_from) || []) mergedAway.add(m);
  }
  const dropped = new Set((report.dropped || []).map((d) => d.id));

  // Every raw ledger id must have exactly one disposition.
  for (const f of ledger) {
    if (!f || !f.id) continue;
    const n = [reported.has(f.id), mergedAway.has(f.id), dropped.has(f.id)].filter(Boolean).length;
    if (n === 0) fail(`reconciliation: raw finding ${f.id} has NO disposition (not reported, merged, or dropped) — a lost finding`);
    if (n > 1) fail(`reconciliation: raw finding ${f.id} has ${n} dispositions — must be exactly one`);
  }
  // Every reported finding must trace to the ledger (unless explicitly post-verification).
  for (const f of report.findings || []) {
    if (!ledgerById[f.id] && f.added_post_verification !== true) {
      fail(`reconciliation: reported finding ${f.id} is not in the ledger and not flagged added_post_verification — untraceable`);
    }
  }
  // Dropped entries need a substantive reason; dropping a ledger crit/high needs a refutation with evidence.
  for (const d of report.dropped || []) {
    if (!d.reason || String(d.reason).trim().length < 8) fail(`reconciliation: dropped ${d.id} needs a substantive reason (≥8 chars)`);
    const orig = ledgerById[d.id];
    if (orig && (orig.severity === 'critical' || orig.severity === 'high')) {
      const v = d.verification || orig.verification || {};
      if (v.status !== 'refuted' || !hasRealEvidence(v.evidence)) {
        fail(`reconciliation: dropping ${d.id} (was ${orig.severity}) requires verification.status="refuted" with real evidence — prove the false positive`);
      }
    }
  }
  // Arithmetic must balance against the stated reconciliation block.
  const r = report.reconciliation || {};
  const counted = { raw: ledger.length, reported: reported.size, merged: mergedAway.size, dropped: dropped.size };
  for (const k of ['raw', 'reported', 'merged', 'dropped']) {
    if (typeof r[k] === 'number' && r[k] !== counted[k]) fail(`reconciliation: stated ${k}=${r[k]} but actual ${k}=${counted[k]}`);
  }
  if (counted.reported + counted.merged + counted.dropped !== counted.raw) {
    fail(`reconciliation: reported(${counted.reported}) + merged(${counted.merged}) + dropped(${counted.dropped}) != raw(${counted.raw})`);
  }
}

// ---- INVARIANT 5: severity may not be laundered between ledger and report --
function checkSeverityLaundering(report, ledgerById) {
  if (!report) return;
  for (const f of report.findings || []) {
    const orig = ledgerById[f.id];
    // (a) same id silently downgraded
    if (orig && SEV_RANK[f.severity] < SEV_RANK[orig.severity]) {
      const v = f.verification || {};
      if (v.verifier_disagreed !== true || !v.note || !String(v.note).trim()) {
        fail(`${f.id}: severity downgraded ${orig.severity}→${f.severity} without a recorded calibration (set verifier_disagreed=true and explain in note)`);
      }
    }
    // (b) a survivor must take the max severity of everything merged into it
    for (const mid of (f.dedup && f.dedup.merged_from) || []) {
      const m = ledgerById[mid];
      if (m && SEV_RANK[f.severity] < SEV_RANK[m.severity]) {
        fail(`${f.id}: survivor at ${f.severity} but absorbed ${mid} at ${m.severity} — a survivor must take the highest severity of its merged findings (else a critical is laundered into a benign finding)`);
      }
    }
  }
}

// ---- INVARIANT 6: attack chains reference real ledger findings -------------
function checkChains(ledger, report, ledgerById) {
  const ledgerIds = new Set(ledger.map((f) => f && f.id).filter(Boolean));
  const reportedIds = new Set((report?.findings || []).map((f) => f && f.id).filter(Boolean));
  for (const f of report?.findings || []) {
    const hasBlock = !!f.chain;
    const isAttack = f.category === 'attack-path';
    // category and chain block must agree (you can't dodge validation by mislabelling)
    if (isAttack && !hasBlock) fail(`${f.id}: category attack-path but no chain block`);
    if (hasBlock && !isAttack) fail(`${f.id}: has a chain block but category is "${f.category}" (must be attack-path)`);
    if (hasBlock) {
      for (const c of f.chain.component_findings || []) {
        if (c === f.id) { fail(`${f.id}: chain component references itself`); continue; }
        if (!ledgerIds.has(c)) fail(`${f.id}: chain component ${c} is not in the ledger`);
      }
      // root_cause_finding (optional): a re-narrated chain folds into ONE reported defect for the
      // client verdict. If set, it must be a real, reported finding AND a component of this chain —
      // otherwise the renderer would fold the chain onto something that isn't there, or hide a finding.
      const rc = f.chain.root_cause_finding;
      if (rc != null && rc !== '') {
        if (typeof rc !== 'string') {
          fail(`${f.id}: chain.root_cause_finding must be a string id (or null for an emergent chain)`);
        } else {
          if (rc === f.id) fail(`${f.id}: chain.root_cause_finding references the chain itself`);
          if (!reportedIds.has(rc)) fail(`${f.id}: chain.root_cause_finding ${rc} is not a reported finding — a re-narrated chain must fold into a finding that is actually in the report (else it is hidden)`);
          if (!(f.chain.component_findings || []).includes(rc)) fail(`${f.id}: chain.root_cause_finding ${rc} must also be one of this chain's component_findings (the root cause is part of the chain)`);
        }
      }
    }
  }
}

// ---- INVARIANT 8: a legal data-protection duty cannot be excluded as not-applicable ----
// When Stage 0 detects a regulated data class (special-category / financial / children / gov-id),
// a data-protection duty is in scope BY DATA CLASS under whatever framework governs that data in
// the app's jurisdiction (GDPR/UK GDPR, HIPAA, PCI-DSS, COPPA, CCPA/CPRA, …) — regardless of any
// stated compliance goal. The failure this prevents: folding that live legal duty into a one-line
// "compliance: not applicable — no stated SOC 2 goal." Certification is deferrable; the duty is not.
// (The check is framework-agnostic: it keys off the data class, not any one statute.)
const REGULATED_CLASS_RE = /(special-category|biometric|genetic|\bhealth\b|financial|children|minor|government-id|location)/;
function checkComplianceDuty(report) {
  if (!report) return;
  const sp = report.stack_profile || {};
  const classes = Array.isArray(sp.data_classes) ? sp.data_classes.map((c) => String(c).toLowerCase()) : [];
  const regulated = classes.filter((c) => REGULATED_CLASS_RE.test(c));
  if (!regulated.length) return; // no regulated class → no special duty (standard data-privacy still runs)
  const scope = report.scope || {};
  const lensesRun = new Set(scope.lenses_run || []);
  const excluded = (scope.excluded_not_applicable && typeof scope.excluded_not_applicable === 'object' && !Array.isArray(scope.excluded_not_applicable))
    ? scope.excluded_not_applicable : {};
  const hasComplianceFinding = (report.findings || []).some((f) => f && f.category === 'compliance');
  const covered = lensesRun.has('soc2-compliance') || hasComplianceFinding || scope.compliance_duty_in_scope === true;
  if (Object.prototype.hasOwnProperty.call(excluded, 'soc2-compliance') && !covered) {
    fail(`compliance-duty: regulated data class(es) [${regulated.join(', ')}] present, but soc2-compliance is listed in excluded_not_applicable and there is no compliance coverage. A legal data-protection duty (under the framework that applies to this data and jurisdiction — GDPR / HIPAA / PCI-DSS / COPPA / CCPA, etc.) is in scope BY DATA CLASS, not by stated goal — fold it out of "not applicable", run the data-protection-duty pass, or record a category:"compliance" finding for the gap. (SOC 2 certification may be deferred; the duty may not.)`);
    return;
  }
  if (!covered) {
    fail(`compliance-duty: regulated data class(es) [${regulated.join(', ')}] present but no data-protection-duty coverage — run soc2-compliance (data-protection-duty mode), set scope.compliance_duty_in_scope=true with the gap reported, or record at least one category:"compliance" finding. The duty is in scope by data class, not by stated goal.`);
  }
}

// ---- INVARIANT 7: roll-call — selected lenses actually ran -----------------
function checkRollCall(report) {
  if (!report) return;
  const scope = report.scope || {};
  const selected = scope.lenses_selected;
  const run = new Set(scope.lenses_run || []);
  if (!Array.isArray(selected)) {
    warn('roll-call: report.scope.lenses_selected not recorded — cannot verify every selected lens ran');
    return;
  }
  const deferred = new Set(scope.lenses_deferred || []);
  for (const lens of selected) {
    if (!run.has(lens) && !deferred.has(lens)) {
      fail(`roll-call: lens "${lens}" was selected but is neither in lenses_run nor lenses_deferred — a silently-skipped lens (mark it deferred for a partial run, or run it)`);
    }
  }
  if (deferred.size > 0 && scope.partial !== true) {
    warn(`roll-call: ${deferred.size} lens(es) deferred but report not marked scope.partial=true — a partial audit should say so`);
  }
}

// ---- coverage (warning only) -----------------------------------------------
function checkCoverage(report, ledger) {
  if (!report) return;
  if (ledger.length === 0) warn('ledger is empty — no findings at all; confirm the pipeline actually ran (valid only for a truly trivial/static repo)');
  const c = report.coverage;
  if (!c) { warn('coverage: no coverage block in report — "all issues" is unmeasured'); return; }
  if (typeof c.files_total === 'number' && typeof c.files_examined === 'number') {
    if (c.files_examined < c.files_total) {
      const pct = ((c.files_examined / c.files_total) * 100).toFixed(0);
      warn(`coverage: ${c.files_examined}/${c.files_total} source files examined (${pct}%) — name the remainder in "what could not be assessed"`);
    }
  } else {
    warn('coverage: files_total/files_examined not reported — coverage has no denominator');
  }
}

// ---- run --------------------------------------------------------------------
const args = parseArgs(process.argv);
if (!args || !args.ledger || !args.report) {
  console.error('usage: node audit-check.mjs <audit-dir>  |  --ledger <f.jsonl> --report <f.json>');
  process.exit(2);
}

const ledger = readLedger(args.ledger);
const report = readReport(args.report);
const ledgerById = Object.create(null);
for (const f of ledger) { if (f && f.id) ledgerById[f.id] = f; }

// Schema over the ledger (raw findings must be well-formed). Severity/verification
// is enforced per-disposition: reported findings are checked directly below; merged
// findings are covered by the laundering check (survivor takes their max severity,
// then must be verified); dropped crit/high are covered by the drop-refutation rule.
for (const f of ledger) checkSchema(f, 'ledger');
for (const f of (report?.findings) || []) {
  checkSchema(f, 'report');
  checkSeverityVerification(f, 'report');
  checkPostVerification(f);
}
checkReconciliation(ledger, report, ledgerById);
checkSeverityLaundering(report, ledgerById);
checkChains(ledger, report, ledgerById);
checkRollCall(report);
checkComplianceDuty(report);
checkCoverage(report, ledger);

// ---- output -----------------------------------------------------------------
const line = '─'.repeat(70);
console.log(line);
console.log(`production-audit integrity check`);
console.log(`  ledger:  ${args.ledger}  (${ledger.length} raw findings)`);
console.log(`  report:  ${args.report}  (${report?.findings?.length ?? 0} reported findings)`);
console.log(line);
if (warnings.length) {
  console.log(`\n⚠  ${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`   - ${w}`);
}
if (failures.length) {
  console.log(`\n✖  ${failures.length} HARD FAILURE(S) — audit is not trustworthy until resolved:`);
  for (const f of failures) console.log(`   - ${f}`);
  console.log(`\n${line}`);
  process.exit(1);
}
console.log(`\n✔  all hard invariants hold${warnings.length ? ' (see warnings above)' : ''}.`);
console.log(line);
process.exit(0);
