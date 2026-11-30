module.exports = {
  networks: { development: { host: "127.0.0.1", port: 7545, network_id: 1337 } },
  compilers: { solc: { version: require.resolve("solc/soljson.js"), settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "shanghai" } } },
  mocha: { timeout: 120000 }
};