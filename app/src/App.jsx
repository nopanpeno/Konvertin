import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import ProtectedRoute from '@/components/ProtectedRoute';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import Layout from '@/components/Layout';
import Akun from '@/pages/Akun';
import Dashboard from '@/pages/Dashboard';
import UserHistory from '@/pages/UserHistory';
import Profil from '@/pages/Profil';
import SettingsLayout from '@/pages/settings/SettingsLayout';
import SettingsAkun from '@/pages/settings/SettingsAkun';
import SettingsProfil from '@/pages/settings/SettingsProfil';
import SettingsNotifikasi from '@/pages/settings/SettingsNotifikasi';
import SettingsKeamanan from '@/pages/settings/SettingsKeamanan';
import SettingsPrivasi from '@/pages/settings/SettingsPrivasi';
import SettingsPaket from '@/pages/settings/SettingsPaket';
import AdminLayout from '@/pages/admin/AdminLayout';
import AdminOverview from '@/pages/admin/AdminOverview';
import AdminUsers from '@/pages/admin/AdminUsers';
import AdminTools from '@/pages/admin/AdminTools';
import AdminPlans from '@/pages/admin/AdminPlans';
import AdminPayments from '@/pages/admin/AdminPayments';
import AdminJobs from '@/pages/admin/AdminJobs';
import AdminSupport from '@/pages/admin/AdminSupport';
import AdminAnnouncements from '@/pages/admin/AdminAnnouncements';
import AdminLogs from '@/pages/admin/AdminLogs';
import AdminAnalytics from '@/pages/admin/AdminAnalytics';
import AdminCatalog from '@/pages/admin/AdminCatalog';
import AdminIntegrations from '@/pages/admin/AdminIntegrations';
import AdminServerHealth from '@/pages/admin/AdminServerHealth';
import AdminSecurity from '@/pages/admin/AdminSecurity';
import AdminBlocked from '@/pages/admin/AdminBlocked';
import Home from '@/pages/Home';
import Blog from '@/pages/Blog';
import Bantuan from '@/pages/Bantuan';
import CaraKerja from '@/pages/CaraKerja';
import PrivasiFile from '@/pages/PrivasiFile';
import PertanyaanUmum from '@/pages/PertanyaanUmum';
import ToolPage from '@/pages/ToolPage';
import Pricing from '@/pages/Pricing';
import CategoryPage from '@/pages/CategoryPage';
import SettingsPreferensi from '@/pages/settings/SettingsPreferensi';
import SettingsTampilan from '@/pages/settings/SettingsTampilan';
import PreferencesProvider from '@/components/preferences/PreferencesProvider';
import InfoPage from '@/pages/InfoPage';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
// Add page imports here

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      {/* Add your page Route elements here */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/tool/:slug" element={<ToolPage />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/kategori/:cat" element={<CategoryPage />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/bantuan" element={<Bantuan />} />
        <Route path="/cara-kerja" element={<CaraKerja />} />
        <Route path="/privasi-file" element={<PrivasiFile />} />
        <Route path="/faq" element={<PertanyaanUmum />} />
        <Route path="/tentang" element={<InfoPage kind="tentang" />} />
        <Route path="/privasi" element={<InfoPage kind="privasi" />} />
        <Route path="/syarat" element={<InfoPage kind="syarat" />} />
        <Route path="/kontak" element={<InfoPage kind="kontak" />} />
        <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
          <Route path="/akun" element={<Akun />} />
          <Route path="/profil" element={<Dashboard />} />
          <Route path="/profil/riwayat" element={<UserHistory />} />
          <Route path="/profil/profil" element={<Profil />} />
          <Route path="/profil/pengaturan" element={<SettingsLayout />}>
            <Route index element={<SettingsAkun />} />
            <Route path="profil" element={<SettingsProfil />} />
            <Route path="notifikasi" element={<SettingsNotifikasi />} />
            <Route path="keamanan" element={<SettingsKeamanan />} />
            <Route path="privasi" element={<SettingsPrivasi />} />
            <Route path="preferensi" element={<SettingsPreferensi />} />
            <Route path="tampilan" element={<SettingsTampilan />} />
            <Route path="paket" element={<SettingsPaket />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="pengguna" element={<AdminUsers />} />
            <Route path="konverter" element={<AdminTools />} />
            <Route path="paket" element={<AdminPlans />} />
            <Route path="pembayaran" element={<AdminPayments />} />
            <Route path="antrean" element={<AdminJobs />} />
            <Route path="bantuan" element={<AdminSupport />} />
            <Route path="pengumuman" element={<AdminAnnouncements />} />
            <Route path="log" element={<AdminLogs />} />
            <Route path="analitik" element={<AdminAnalytics />} />
            <Route path="katalog" element={<AdminCatalog />} />
            <Route path="integrasi" element={<AdminIntegrations />} />
            <Route path="server" element={<AdminServerHealth />} />
            <Route path="keamanan" element={<AdminSecurity />} />
            <Route path="blokir" element={<AdminBlocked />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <PreferencesProvider>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </PreferencesProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App