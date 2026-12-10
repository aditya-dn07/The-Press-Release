const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { Buffer } = require('node:buffer');

it('creates opaque keys, rejects paths and enforces byte and MIME limits', async()=>{
  const { LocalStorage } = await import('../dist/media/storage.js');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(),'tpr-uploads-'));
  try {
    const storage = new LocalStorage(dir, 12);
    const png = Buffer.from('89504e470d0a1a0a','hex');
    const stored = await storage.put(png,'image/png');
    expect(await storage.get(stored.key)).toEqual(png);
    for (const key of ['../secret','..\\secret','/absolute','C:\\private',stored.key+'/x']) {
      await expect(storage.get(key)).rejects.toThrow(/key/);
    }
    await expect(storage.put(png,'text/html')).rejects.toThrow(/MIME/);
    await expect(storage.put(Buffer.from('not png'),'image/png')).rejects.toThrow(/MIME/);
    await expect(storage.put(Buffer.alloc(13),'image/png')).rejects.toThrow(/size/);
    expect(await fs.readdir(dir)).toEqual([stored.key]);
  } finally { await fs.rm(dir,{recursive:true,force:true}); }
});
