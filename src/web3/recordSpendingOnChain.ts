import { ethers } from "ethers";
import { ContractAddress } from "../contracts/ContractAddress";
import { SpendingLedgerABI } from "../contracts/SpendingLedgerAbi";

export async function recordSpendingOnChain(dataToHash: string) {
  if (!window.ethereum) throw new Error("MetaMask not installed");

  try {
    // 1️⃣ Request account access
    await window.ethereum.request({ method: "eth_requestAccounts" });

    // 2️⃣ Setup provider and signer
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const signer = provider.getSigner();

    // 🔍 Verify network and contract
    const network = await provider.getNetwork();
    console.log("Connected to chain ID:", network.chainId);
    
    const code = await provider.getCode(ContractAddress);
    if (code === "0x") {
      throw new Error(`No contract deployed at ${ContractAddress} on chain ${network.chainId}`);
    }

    // 3️⃣ Create contract instance
    const contractWithSigner = new ethers.Contract(
      ContractAddress,
      SpendingLedgerABI,
      signer
    );

    // 4️⃣ Convert the data string into bytes32 hash
    const bytes32Hash = ethers.utils.keccak256(
      ethers.utils.toUtf8Bytes(dataToHash)
    );

    // 5️⃣ Send transaction to record spending
    const tx = await contractWithSigner.recordSpending(bytes32Hash);
    await tx.wait();

    // 6️⃣ Read count - try-catch for better error info
    try {
      const chainIndexBN = await contractWithSigner.count();
      const chainIndex = chainIndexBN.toNumber() - 1;
      
      return { txHash: tx.hash, chainIndex };
    } catch (countError) {
      console.error("Error calling count():", countError);
      // Return tx hash even if count fails
      return { txHash: tx.hash, chainIndex: null };
    }

  } catch (error) {
    console.error("Transaction error:", error);
    throw error;
  }
}