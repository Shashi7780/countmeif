// Local copy of the live testnet, for checking contract logic only.
const hist={hardforkHistory:{prague:{blockNumber:0}},name:'BSC testnet',chainType:'l1'};
export default {networks:{plain:{type:'edr-simulated',chainId:97,chainType:'l1',hardfork:'prague'},node:{type:'edr-simulated',chainId:97,hardfork:'prague',forking:{url:process.env.RPC_URL||'https://bsc-testnet-rpc.publicnode.com'}}},chainDescriptors:{97:hist}};
