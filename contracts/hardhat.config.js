const old = { hardforkHistory: { prague: { blockNumber: 0 } }, name: 'BNB testnet', chainType: 'l1' };
export default {
  solidity: { version: '0.8.36', settings: { optimizer: { enabled: true, runs: 200 }, viaIR: true, evmVersion: 'cancun' } },
  paths: { sources: './src', tests: { solidity: './test' } },
  test: { solidity: { chainId: 97n, fuzz: { runs: 200, seed: '0x20261226' }, invariant: { runs: 24, depth: 60, failOnRevert: true } } },
  networks: { fork: { type: 'edr-simulated', chainId: 97, hardfork: 'prague', forking: { url: process.env.RPC_URL || 'https://bsc-testnet-rpc.publicnode.com' } } },
  chainDescriptors: { 97: old },
};
