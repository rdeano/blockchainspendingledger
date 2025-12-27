import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PublicSpendingList from './pages/PublicSpendingList';
import Login from './pages/Login';
import Admin from './pages/Admin';
import RequireAuth from './components/RequireAuth';
import AddSpending from './pages/AddSpending';
import EditSpending from './pages/EdistSpending';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicSpendingList />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <Admin />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/add"
          element={
            <RequireAuth>
              <AddSpending />
            </RequireAuth>
          }
        />

        <Route 
          path="/admin/edit/:id" 
          element={
            <RequireAuth>
              <EditSpending />
            </RequireAuth>
          }  
        />

      </Routes>
    </BrowserRouter>
  );
}
