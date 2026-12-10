const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

it('commits complete local mail files for verification, reset and both invitation purposes', async () => {
  const { LocalOutbox } = await import('../dist/auth/local-outbox.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tpr-outbox-'));
  try {
    const mail = new LocalOutbox(dir);
    const purposes = ['verify_email','reset_password','contributor_invite','staff_invite'];
    for (const purpose of purposes) mail.send({ purpose, to:'demo@example.invalid', url:'http://localhost/#'+randomUUID() });
    const messages = fs.readdirSync(dir).map(f => JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
    expect(messages.map(m => m.purpose).sort()).toEqual(purposes.sort());
    expect(messages.every(m => m.url.startsWith('http://localhost/#'))).toBe(true);
  } finally { fs.rmSync(dir, { recursive:true, force:true }); }
});
