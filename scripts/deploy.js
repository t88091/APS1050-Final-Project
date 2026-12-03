// Deploys Adoption and writes its address + ABI to src/Adoption.json for the front end.
// Usage (with `npx hardhat node` running in another terminal):
//   npx hardhat run scripts/deploy.js --network localhost
import hre, { network, artifacts } from "hardhat";
import { writeFileSync } from "node:fs";

// Default to the local Hardhat node. Naming the network explicitly also avoids a
// Windows quirk where --network is lost if the folder path casing differs.
const networkName = hre.globalOptions.network ?? "localhost";
const { ethers } = await network.getOrCreate(networkName);
console.log(`Deploying to network: ${networkName}`);

const adoption = await ethers.deployContract("Adoption");
await adoption.waitForDeployment();

const address = await adoption.getAddress();
const { chainId } = await ethers.provider.getNetwork();
const { abi } = await artifacts.readArtifact("Adoption");

const outFile = new URL("../src/Adoption.json", import.meta.url);
writeFileSync(
  outFile,
  JSON.stringify({ address, chainId: Number(chainId), abi }, null, 2)
);

console.log(`Adoption deployed to ${address} (chain ${chainId})`);
console.log("Wrote src/Adoption.json");
