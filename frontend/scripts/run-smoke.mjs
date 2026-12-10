import {spawn} from "node:child_process";
import {once} from "node:events";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import fixtures from "../../backend/test/public-fixture.cjs";

const cwd=fileURLToPath(new URL("../",import.meta.url));
const origin="http://127.0.0.1:32179";
const requested=process.argv.slice(2);
const batches=requested.length?[requested]:[
  ["public-pages.spec.ts","public-discovery.spec.ts"],
  ["reader.spec.ts","--project=desktop"],
  ["reader.spec.ts","--project=mobile"],
  ["client.spec.ts","--project=desktop"],
  ["client.spec.ts","--project=mobile"]
];
for(const args of batches){
  const suite=await fixtures.fixture(origin);
  try{
    await fixtures.seedVisibilityEdges(suite.db);
    const db=suite.db.connectionParameters;
    const databaseUrl=new URL("postgresql://127.0.0.1:"+db.port+"/"+db.database);
    databaseUrl.username=db.user;databaseUrl.password=db.password;
    const cli=createRequire(import.meta.url).resolve("@playwright/test/cli");
    const child=spawn(process.execPath,[cli,"test",...args],{cwd,stdio:"inherit",env:{
      ...process.env,PUBLIC_API_BASE_URL:suite.base,READER_TEST_OUTBOX:suite.dir,CLIENT_TEST_DATABASE_URL:databaseUrl.href,NEXT_TELEMETRY_DISABLED:"1"
    }});
    const [code]=await once(child,"close");
    suite.check();
    if(code!==0){process.exitCode=code??1;break;}
  }finally{await suite.close();}
}
