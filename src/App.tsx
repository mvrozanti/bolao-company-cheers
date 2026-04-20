import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import Participants from "./pages/Participants";
import Predictions from "./pages/Predictions";
import Feed from "./pages/Feed";
import Ranking from "./pages/Ranking";
import Matches from "./pages/Matches";
import Scoring from "./pages/Scoring";
import RankingHistory from "./pages/RankingHistory";
import Rules from "./pages/Rules";
import Branding from "./pages/Branding";
import Admin from "./pages/Admin";
import CompanySettings from "./pages/CompanySettings";
import MyAccount from "./pages/MyAccount";
import NotFound from "./pages/NotFound";
import CriarLiga from "./pages/CriarLiga";
import Demo from "./pages/Demo";
import Performance from "./pages/Performance";

const queryClient = new QueryClient();

const AuthenticatedLayout = () => (
  <ProtectedRoute>
    <AppLayout />
  </ProtectedRoute>
);

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/criar-liga" element={<CriarLiga />} />
                <Route path="/demo" element={<Demo />} />

                <Route element={<AuthenticatedLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/predictions" element={<Predictions />} />
                  <Route path="/feed" element={<Feed />} />
                  <Route path="/ranking" element={<Ranking />} />
                  <Route path="/matches" element={<Matches />} />
                  <Route path="/rules" element={<Rules />} />
                  <Route path="/desempenho" element={<Performance />} />
                  <Route path="/my-account" element={<MyAccount />} />
                  {/* Admin company routes */}
                  <Route path="/participants" element={
                    <ProtectedRoute adminOnly><Participants /></ProtectedRoute>
                  } />
                  <Route path="/scoring" element={
                    <ProtectedRoute adminOnly><Scoring /></ProtectedRoute>
                  } />
                  <Route path="/ranking-history" element={
                    <ProtectedRoute adminOnly><RankingHistory /></ProtectedRoute>
                  } />
                  <Route path="/branding" element={
                    <ProtectedRoute adminOnly><Branding /></ProtectedRoute>
                  } />
                  <Route path="/settings" element={
                    <ProtectedRoute adminOnly><CompanySettings /></ProtectedRoute>
                  } />
                  {/* Admin global only */}
                  <Route path="/admin" element={
                    <ProtectedRoute requiredRole="admin_global"><Admin /></ProtectedRoute>
                  } />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </ErrorBoundary>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
