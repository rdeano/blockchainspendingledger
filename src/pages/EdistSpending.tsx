import { useEffect, useState } from 'react';
import {
  Container,
  TextField,
  Button,
  Typography,
  Box,
  CircularProgress,
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import AppBarShared from '../components/AppBar';

type SpendingRecord = {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string | null;
  receipt_url: string | null;
};

export default function EditSpending() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [record, setRecord] = useState<SpendingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    date: '',
    category: '',
    amount: '',
    description: '',
  });

  // Fetch record
  useEffect(() => {
    const fetchRecord = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('spending_records')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error(error);
        setLoading(false);
        return;
      }

      setRecord(data);
      setFormData({
        date: data.date,
        category: data.category,
        amount: data.amount.toString(),
        description: data.description ?? '',
      });
      setLoading(false);
    };

    fetchRecord();
  }, [id]);

  // Handle form changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Save changes
  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from('spending_records')
      .update({
        date: formData.date,
        category: formData.category,
        amount: parseFloat(formData.amount),
        description: formData.description,
      })
      .eq('id', id);

    setSaving(false);

    if (error) {
      console.error(error);
      alert('Failed to update record.');
      return;
    }

    navigate('/admin');
  };

  if (loading) {
    return (
      <Container sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (!record) {
    return (
      <Container sx={{ mt: 4 }}>
        <Typography>Record not found.</Typography>
      </Container>
    );
  }

  return (
    <>
      <AppBarShared>

      <Container maxWidth="sm">
        <Typography variant="h5" sx={{ mb: 3 }}>
          Edit Spending Record
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt:4 }}>
          <TextField
            label="Date"
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="Category"
            name="category"
            value={formData.category}
            onChange={handleChange}
          />
          <TextField
            label="Amount"
            name="amount"
            type="number"
            value={formData.amount}
            onChange={handleChange}
          />
          <TextField
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            multiline
            rows={3}
          />

          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="contained"
              color="primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
            <Button variant="outlined" onClick={() => navigate('/admin')}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Container>
      </AppBarShared>
    </>

  );
}
