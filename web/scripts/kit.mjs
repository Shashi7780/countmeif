// Bundles only the parts of Primus's encryption kit that run in the browser, into public/. Run by dev and build.
// Kept apart from the app bundle because it starts its own workers and is needed only when someone answers.
import {build} from 'esbuild';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),sdk=path.join(root,'node_modules/@primuslabs/fhetransform-sdk/dist');
const pub=p=>path.join(root,'public',p);for(const d of ['kit','native']){fs.rmSync(pub(d),{recursive:true,force:true});fs.mkdirSync(pub(d),{recursive:true})}
const plugin={name:'primus',setup(b){b.onResolve({filter:/native\/fhe-api\.js$/},()=>({path:'/native/fhe-api.js',external:true}));
 b.onResolve({filter:/^primus:/},a=>({path:path.join(sdk,a.path.slice(7))}));
 // Primus's kit can write numbers to its log. The logger is replaced by one that does nothing, here and in the worker.
 b.onLoad({filter:/core[\\/]logger\.js$/},()=>({contents:'const no=()=>{};export const logger=new Proxy({},{get:()=>no});export const setLogLevel=no;',loader:'js'}))}};
await build({entryPoints:{kit:path.join(root,'kit/entry.js'),worker:path.join(sdk,'wasm/worker.js')},outdir:pub('kit'),bundle:true,format:'esm',platform:'browser',conditions:['browser'],target:'es2022',minify:true,legalComments:'eof',plugins:[plugin],define:{global:'globalThis'},logLevel:'warning'});
for(const f of ['fhe-api.js','fhe-api.worker.js','fhe-api.wasm'])fs.copyFileSync(path.join(sdk,'native',f),pub('native/'+f));
fs.copyFileSync(path.join(sdk,'native/kms/web/kms_lib_bg.wasm'),pub('kit/kms_lib_bg.wasm'));
console.log('kit ready:',fs.readdirSync(pub('kit')).map(f=>f+' '+(fs.statSync(pub('kit/'+f)).size/1e6).toFixed(2)+' MB').join(', '));
