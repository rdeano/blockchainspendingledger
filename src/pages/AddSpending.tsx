import { useState } from 'react';
import {
  Container,
  TextField,
  Button,
  Typography,
  Box,
  MenuItem,
  Alert,
  Paper,
} from '@mui/material';
import { supabase } from '../services/supabase';
import AppBarShared from '../components/AppBar';
import { recordSpendingOnChain } from '../web3/recordSpendingOnChain';
import { ethers } from 'ethers';
import { ContractAddress } from '../contracts/ContractAddress';
import { SpendingLedgerABI } from '../contracts/SpendingLedgerAbi';

const categories = [
  'Infrastructure',
  'Supplies',
  'Salaries',
  'Maintenance',
  'Other',
];



export default function AddSpending() {

  const [date, setDate] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  // @ts-ignore
  const provider = new ethers.providers.Web3Provider(window.ethereum);
  const contractAddress = ContractAddress; // replace with deployed contract
  const contract = new ethers.Contract(contractAddress, SpendingLedgerABI, provider);

// helper
async function hashFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError(null);
  setSuccess(false);
  setLoading(true);

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    // Upload receipt if exists
    let receiptUrl: string | null = null;
    if (receipt) {
      const filePath = `${user.id}/${Date.now()}_${receipt.name}`;
      const { error: uploadError } = await supabase.storage
        .from("receipts")
        .upload(filePath, receipt);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("receipts").getPublicUrl(filePath);
      receiptUrl = data.publicUrl;
    }

    // Create data string for hashing
    const dataToHash = receipt
      ? await hashFile(receipt)  // If receipt exists, hash the file
      : `${date}|${category}|${amount}|${description}`; // Otherwise, create data string

    // Hash the data (this is what goes on-chain AND in database)
    const bytes32Hash = ethers.utils.keccak256(
      ethers.utils.toUtf8Bytes(dataToHash)
    );

    // Send to blockchain
    const { txHash, chainIndex } = await recordSpendingOnChain(dataToHash);

    // Save full record to Supabase with HASHED receipt_hash
    const { error: insertError } = await supabase
      .from("spending_records")
      .insert({
        date,
        amount: Number(amount),
        category,
        description,
        receipt_url: receiptUrl,
        receipt_hash: bytes32Hash,  // Store the HASH (0x44f45...)
        tx_hash: txHash,
        chain_index: chainIndex,
        created_by: user.id,
      });
    if (insertError) throw insertError;

    // Reset UI
    setSuccess(true);
    setDate("");
    setAmount("");
    setCategory("");
    setDescription("");
    setReceipt(null);
  } catch (err: any) {
    console.error(err);
    setError(err.message ?? "Something went wrong");
  } finally {
    setLoading(false);
  }
};


  return (
    <>
      <AppBarShared>
    
      <Container maxWidth="sm">
        <Box mt={4}>
          <Paper sx={{ p: 4 }}>
            <Typography variant="h5" mb={2}>
              Add Spending Record
            </Typography>

            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">Record saved</Alert>}

            <Box component="form" onSubmit={handleSubmit} mt={2}>
              <TextField
                label="Date"
                type="date"
                fullWidth
                required
                margin="normal"
                InputLabelProps={{ shrink: true }}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />

              <TextField
                label="Amount"
                type="number"
                fullWidth
                required
                margin="normal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />

              <TextField
                label="Category"
                select
                fullWidth
                required
                margin="normal"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="Description"
                fullWidth
                multiline
                rows={3}
                margin="normal"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <Button
                variant="outlined"
                component="label"
                fullWidth
                sx={{ mt: 2 }}
              >
                Upload Receipt
                <input
                  type="file"
                  hidden
                  accept=".pdf,image/*"
                  onChange={(e) =>
                    setReceipt(e.target.files?.[0] || null)
                  }
                />
              </Button>

              {receipt && (
                <Typography variant="body2" mt={1}>
                  {receipt.name}
                </Typography>
              )}

              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3 }}
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Record'}
              </Button>
            </Box>
          </Paper>
        </Box>
      </Container>

      </AppBarShared>
    </>
  );
}
