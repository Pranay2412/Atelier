import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { MarketplacePage } from './pages/MarketplacePage.jsx';
import { ArtworkDetailPage } from './pages/ArtworkDetailPage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { CustomerDashboard } from './pages/CustomerDashboard.jsx';
import { ArtistDashboard } from './pages/ArtistDashboard.jsx';
import { EventListerDashboard } from './pages/EventListerDashboard.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';
import { ExhibitionsPage } from './pages/ExhibitionsPage.jsx';
import { ExhibitionDetailPage } from './pages/ExhibitionDetailPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="artworks" element={<MarketplacePage />} />
            <Route path="artworks/:identifier" element={<ArtworkDetailPage />} />
            <Route path="exhibitions" element={<ExhibitionsPage />} />
            <Route path="exhibitions/:id" element={<ExhibitionDetailPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route
              path="dashboard"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="artist/dashboard"
              element={
                <ProtectedRoute roles={['artist']}>
                  <ArtistDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="event-lister/dashboard"
              element={
                <ProtectedRoute roles={['event_lister']}>
                  <EventListerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
