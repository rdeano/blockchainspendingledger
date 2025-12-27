// src/web3/getLedgerContract.ts
import { ethers } from "ethers";
import { SpendingLedgerABI } from "../contracts/SpendingLedgerAbi";

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // your deployed address

export function getLedgerContract() {
  if (!window.ethereum) {
    throw new Error("MetaMask not installed");
  }

  const provider = new ethers.providers.Web3Provider(window.ethereum);
  const signer = provider.getSigner();

  return new ethers.Contract(
    CONTRACT_ADDRESS,
    SpendingLedgerABI,
    signer
  );
}
