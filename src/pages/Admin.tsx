import { useEffect, useState } from 'react';
import {
  Typography,
  Box,
  Container,
  CircularProgress,
} from '@mui/material';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';
import AppBarShared from '../components/AppBar';
import AdminSpendingTable from './AdminSpendingTable';

type UserProfile = {
  email: string;
  role: string;
};

export default function Admin() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        navigate('/login');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error(error);
        return;
      }

      setProfile({
        email: user.email ?? '',
        role: data.role,
      });

      setLoading(false);
    };

    loadProfile();
  }, [navigate]);



  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <AppBarShared />

      <Container sx={{ mt: 4 }}>
        <AdminSpendingTable />

      </Container>


    </>
  );
}
