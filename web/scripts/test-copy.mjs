// The same app, pointed at the test copy of the contract. That copy trusts our own proof key, so tests need no GitHub accounts.
import {spawn} from 'child_process';
const a=process.argv[2];
spawn(process.execPath,['node_modules/next/dist/bin/next',...(a==='build'?['build']:['start','-p','4321','-H','localhost'])],{stdio:'inherit',env:{...process.env,COUNTMEIF_DIST:'.next-test',NEXT_PUBLIC_CIRCLE_ADDRESS:'0xb717921F425FE4816B5ea5aCBE970dd665E23511'}}).on('exit',c=>process.exit(c??1));
