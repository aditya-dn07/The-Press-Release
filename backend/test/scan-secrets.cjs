// Local, value-redacting heuristic search; no network advisory or secret service.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const console = require('node:console');
const root = path.resolve('..');
const files = [...new Set(execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  {cwd:root, encoding:'utf8'}).split('\0').filter(Boolean))];
const findings = [];
let scanned=0;
const placeholder = value => /placeholder|replace|example|your[-_]|\[masked\]|\[redacted\]|<[^>]+>|%[A-Z_]+%|\$\{/i.test(value);
for(const file of files) {
  const data=fs.readFileSync(path.join(root,file));
  if(data.includes(0)) continue;
  scanned++;
  const text=data.toString('utf8');
  const rules=[
    ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g],
    ['provider credential', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk_live_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16})\b/g],
    ['credentialed URL', /\b(?:postgres(?:ql)?|mysql|redis|https?):\/\/[^/\s:@]+:([^@\s/]+)@[^\s'"<>]+/g],
    ['literal secret assignment', /\b(?:AUTH_SECRET|SESSION_SECRET|MFA_ENCRYPTION_KEY|TOTP_SECRET|totpSecret|password|token|backupCode)\s*[:=]\s*(['"])([^\r\n'"]{12,})\1/g],
    ['literal otpauth secret', /otpauth:\/\/[^\s'"<>]*[?&]secret=[A-Z2-7]{16,}/gi],
  ];
  for(const [rule,regex] of rules) for(const match of text.matchAll(regex)) {
    const value=rule==='credentialed URL'?match[1]:rule==='literal secret assignment'?match[2]:match[0];
    if(placeholder(value)) continue;
    findings.push({file,line:text.slice(0,match.index).split('\n').length,rule});
  }
}
console.info('Tracked + non-ignored text files scanned: '+scanned);
for(const finding of findings) console.info(finding.file+':'+finding.line+' '+finding.rule+' [VALUE OMITTED]');
console.info('Credential-like literal findings: '+findings.length);
console.info('Scope: private keys, provider credentials, credentialed URLs and literal auth/password/token/factor assignments; not proof of absence of every possible secret.');
process.exitCode=findings.length?1:0;
