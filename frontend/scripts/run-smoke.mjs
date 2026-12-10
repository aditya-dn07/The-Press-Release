import {spawn} from "node:child_process";
import {once} from "node:events";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import fixtures from "../../backend/test/public-fixture.cjs";

const cwd=fileURLToPath(new URL("../",import.meta.url));
const origin="http://127.0.0.1:32179";
const suite=await fixtures.fixture(origin);
try {
  await fixtures.seedVisibilityEdges(suite.db);
  const cli=createRequire(import.meta.url).resolve("@playwright/test/cli");
  const child=spawn(process.execPath,[cli,"test",...process.argv.slice(2)],{cwd,stdio:"inherit",env:{
    ...process.env,PUBLIC_API_BASE_URL:suite.base,NEXT_TELEMETRY_DISABLED:"1"
  }});
  const [code]=await once(child,"exit");
  process.exitCode=code??1;
}finally{await suite.close();}
