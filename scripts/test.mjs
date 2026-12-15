import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const dir=mkdtempSync(join(tmpdir(),'karaoke-test-'));
try {
 const run=(cmd,args)=>{const r=spawnSync(cmd,args,{stdio:'inherit'});if(r.error)throw r.error;if(r.status!==0)throw Error(`${cmd} failed: ${r.status}`)};
 run('tsc',['lib/customer.ts','lib/admin-policy.ts','lib/content-validation.ts','lib/payment-state.ts','lib/booking-time.ts','lib/hours.ts','lib/pricing.ts','lib/request-security.ts','lib/quote.ts','--target','ES2020','--module','commonjs','--skipLibCheck','--outDir',dir]);
 run(process.execPath,['tests/customer.test.cjs',join(dir,'customer.js')]);
 run(process.execPath,['tests/admin-policy.test.cjs',join(dir,'admin-policy.js')]);
 run(process.execPath,['tests/content-validation.test.cjs',join(dir,'content-validation.js')]);
 run(process.execPath,['tests/payment-state.test.cjs',join(dir,'payment-state.js')]);
 run(process.execPath,['tests/booking-time.test.cjs',join(dir,'booking-time.js')]);
 run(process.execPath,['tests/hours.test.cjs',join(dir,'hours.js')]);
 run(process.execPath,['tests/pricing.test.cjs',join(dir,'pricing.js')]);
 run(process.execPath,['tests/request-security.test.cjs',join(dir,'request-security.js')]);
 run(process.execPath,['tests/quote.test.cjs',join(dir,'quote.js')]);
} finally {rmSync(dir,{recursive:true,force:true})}
