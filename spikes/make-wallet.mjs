// Makes one new testnet-only wallet and stores the key in spikes/.env. Prints only the address.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createRequire} from 'module';
const here=path.dirname(fileURLToPath(import.meta.url));const {ethers}=createRequire(path.join(here,'fhe/package.json'))('ethers');
const f=path.join(here,'.env');let s=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';
for(const k of ['MAIN_KEY','OTHER_KEY']){let m=s.match(new RegExp('^'+k+'=(0x[0-9a-f]{64})$','m'));let w=m?new ethers.Wallet(m[1]):ethers.Wallet.createRandom();
 if(!m)s+=`${k}=${w.privateKey}\n`;console.log(k.replace('_KEY',''),w.address,m?'(already there)':'(new)');}
fs.writeFileSync(f,s,{mode:0o600});
