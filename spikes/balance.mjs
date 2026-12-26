import {provider} from './fhe/lib.mjs';import {createRequire} from 'module';const {ethers}=createRequire(new URL('./fhe/package.json',import.meta.url))('ethers');
for(const k of ['MAIN_KEY','OTHER_KEY']){const w=new ethers.Wallet(process.env[k]);console.log(k.replace('_KEY',''),w.address,ethers.formatEther(await provider.getBalance(w.address)),'tBNB')}
