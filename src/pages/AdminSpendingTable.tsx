import { useEffect, useState } from 'react';
import {
  Container,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Link,
  CircularProgress,
  Typography,
  Button,
} from '@mui/material';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';
import { SpendingLedgerABI } from '../contracts/SpendingLedgerAbi';
import { ContractAddress } from '../contracts/ContractAddress';

type SpendingRecord = {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string | null;
  receipt_url: string | null;
  receipt_hash: string;
  tx_hash: string;
  chain_index : number;
};

export default function AdminSpendingTable() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<(SpendingRecord & { verified?: boolean })[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // @ts-ignore
  const provider = new ethers.providers.Web3Provider(window.ethereum);
  const contractAddress = ContractAddress; // replace with deployed contract
  const contract = new ethers.Contract(contractAddress, SpendingLedgerABI, provider);

  const fetchRecords = async () => {
    setLoading(true);
    
    const { data, error } = await supabase
      .from('spending_records')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      console.error(error);
      setLoading(false);
      return;
    }

    if (data) {
      console.log('📊 Total records fetched:', data.length);
      
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const contract = new ethers.Contract(
        ContractAddress,
        SpendingLedgerABI,
        provider
      );
      
      const verifiedRecords = await Promise.all(data.map(async (record: SpendingRecord) => {
        let verified = false;
        
        if (record.chain_index !== null && record.chain_index !== undefined) {
          try {
            // Get hash from blockchain
            const onChainHash = await contract.records(record.chain_index);
            
            // Hash the CURRENT data
            const currentData = `${record.date}|${record.category}|${record.amount}|${record.description || ''}`;
            const currentDataHash = ethers.utils.keccak256(
              ethers.utils.toUtf8Bytes(currentData)
            );
            
            // Compare CURRENT data hash with blockchain
            verified = onChainHash.toLowerCase() === currentDataHash.toLowerCase();
            
          } catch (err) {
            console.error('  ❌ Error verifying:', err);
          }
        } else {
          console.log('  ⚠️ No chain_index');
        }
        
        return { ...record, verified };
      }));

      setRecords(verifiedRecords);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleEdit = (id: string) => {
    navigate('/admin/edit/' + id);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;

    setDeletingId(id);
    const { error } = await supabase.from('spending_records').delete().eq('id', id);
    setDeletingId(null);

    if (error) {
      console.error(error);
      alert('Failed to delete record.');
      return;
    }

    fetchRecords();
  };

  if (loading) {
    return (
      <Container sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (records.length === 0) {
    return (
      <Container sx={{ mt: 4 }}>
        <Typography>No spending records found.</Typography>
      </Container>
    );
  }

  return (
    <Container sx={{ mt: 4 }}>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Receipt</TableCell>
              <TableCell>Verified</TableCell>
              <TableCell sx={{ textAlign: 'center' }}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {records.map((record) => (
              <TableRow key={record.id}>
                <TableCell>{record.date}</TableCell>
                <TableCell>{record.category}</TableCell>
                <TableCell>{record.amount.toFixed(2)}</TableCell>
                <TableCell>{record.description}</TableCell>
                <TableCell>
                  {record.receipt_url ? (
                    <Link href={record.receipt_url} target="_blank" rel="noopener">
                      View
                    </Link>
                  ) : (
                    'N/A'
                  )}
                </TableCell>
                <TableCell>
                  {record.verified ? (
                    <Typography color="green">✅</Typography>
                  ) : (
                    <Typography color="red">❌</Typography>
                  )}
                </TableCell>
                <TableCell sx={{ textAlign: 'center' }}>
                  <Button
                    onClick={() => handleEdit(record.id)}
                    variant="contained"
                    color="primary"
                    size="small"
                  >
                    Edit
                  </Button>
                  <Button
                    onClick={() => handleDelete(record.id)}
                    variant="contained"
                    color="error"
                    size="small"
                    sx={{ ml: 1 }}
                  >
                    {deletingId === record.id ? 'Deleting...' : 'Delete'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
}
