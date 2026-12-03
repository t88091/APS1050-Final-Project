# Pet Shop dapp (Hardhat 3 + MetaMask + ethers.js)

The Truffle "Pet Shop" tutorial dapp, migrated to **Hardhat 3**. A Solidity `Adoption`
contract records who adopted each of 16 pets; a jQuery + ethers.js v6 front end lets you adopt
them from MetaMask. (Earlier versions used web3.js, which was retired in 2025;
[`Web3_vs_ethers.txt`](Web3_vs_ethers.txt) lists what changed.)

## Requirements

- Node.js (22 or newer recommended) and npm
- MetaMask in your browser (tested with Firefox)

## Install

```
npm install
```

## Run it

Use two terminals in the project folder.

**Terminal 1: start the local blockchain** (leave it running)

```
npm run node
```

This starts a Hardhat node at `http://127.0.0.1:8545` (chain ID `31337`) and prints 20 test
accounts, each funded with 10,000 test ETH.

**Terminal 2: deploy the contract, then start the website**

```
npm run deploy
npm run dev
```

`npm run deploy` writes the contract address and ABI to `src/Adoption.json`, which the
website reads. `npm run dev` serves the site at http://localhost:3000.

The Hardhat node keeps everything in memory. **Every time you restart it, run
`npm run deploy` again**, and in MetaMask use *Settings → Developer tools → Delete activity and nonce data*
(older MetaMask: *Settings → Advanced → Clear activity tab data*)
to avoid nonce errors.

## Set up MetaMask (once)

Follow **Part A** of [`MetaMaskSetup.txt`](MetaMaskSetup.txt). In short:

1. Install MetaMask in Firefox and choose **Create a new wallet**. Don't import Hardhat's test
   phrase (`test test … junk`): newer MetaMask then finds and keeps checking 20+ accounts, which
   makes it very slow.
2. Before pressing **Done**, open **Manage default settings**: turn off **Basic functionality**
   (this makes MetaMask fast) and **Backup and sync**, and add the network *Hardhat Local*,
   RPC URL `http://127.0.0.1:8545`, chain ID `31337`, symbol `ETH`. Ignore the "GoChain Testnet"
   suggestion.
3. Import Hardhat's Account #0 (`0xf39F…2266`) with its private key, which `npm run node` prints.
   The Pet Shop needs only this account. Hide the new wallet's own empty Account 1.

> **Warning:** the Hardhat private keys are public, and with basic functionality off MetaMask
> doesn't warn about phishing. Use this wallet (ideally in its own Firefox profile) for local
> testing only, and never send real funds to it.

## Use the site

1. Open http://localhost:3000 and click **Connect Wallet**. Approve the connection in
   MetaMask. If no window appears, click the MetaMask icon in the toolbar, because the
   request may be waiting there.
2. Click **Adopt** on a pet and confirm the transaction. The button changes to **Success**.

If something fails, the page shows the step and MetaMask error code. Details are in the
browser console (F12).

| Error | Meaning |
|---|---|
| `4001` User rejected the request | You clicked Reject when connecting, or the MetaMask window closed before you approved |
| `ACTION_REJECTED` (console) | You clicked Reject on the adoption transaction |
| `-32002` Request already pending | A request is waiting in MetaMask: click the MetaMask icon and approve it |
| "Parameter decoding error" in console | MetaMask isn't on the Hardhat network yet (or the contract isn't deployed) |

## Tests

```
npm test
```

Runs the Solidity tests in `contracts/Adoption.t.sol`.

## Project layout

| Path | What it is |
|---|---|
| `contracts/Adoption.sol` | The contract: `adopt(petId)` and `getAdopters()` |
| `contracts/Adoption.t.sol` | Hardhat 3 Solidity tests |
| `scripts/deploy.js` | Deploys the contract and writes `src/Adoption.json` |
| `hardhat.config.js` | Compiler settings and the `localhost` network |
| `src/` | The website: `index.html`, `js/app.js`, `pets.json`, images |
| `src/js/ethers.umd.min.js` | Copy of `node_modules/ethers/dist/ethers.umd.min.js`. Re-copy it after upgrading `ethers` |
