import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Suspense, lazy } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";

// PERF-002 — Route-level code splitting
const Index = lazy(() => import("./pages/Index"));
const Login = lazy(() => import("./pages/Login"));
const Booking = lazy(() => import("./pages/Booking"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const PersonnelManager = lazy(() => import("./pages/admin/Personnel"));
const CreateService = lazy(() => import("./pages/admin/CreateService"));
const ManageServices = lazy(() => import("./pages/admin/ManageServices"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const CustomerManagement = lazy(() => import("./pages/admin/Customers"));
const AuditLogs = lazy(() => import("./pages/admin/AuditLogs"));
const Settings = lazy(() => import("./pages/admin/Settings"));
const Team = lazy(() => import("./pages/Team"));
const MyBookings = lazy(() => import("./pages/MyBookings"));
const Profile = lazy(() => import("./pages/Profile"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const RouteFallback = () => (
  <div className="flex h-screen items-center justify-center text-slate-500 font-medium">
    Loading...
  </div>
);

/**
 * AUTH-002 note: Frontend guards are UX only. Real enforcement requires Supabase RLS
 * (see supabase/migrations/001_rls_policies.sql).
 */
const ProtectedRoute = ({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) => {
  const { user, profile, loading } = useAuth();

  if (loading) return <RouteFallback />;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && profile?.role !== 'admin') return <Navigate to="/" replace />;

  return <>{children}</>;
};

const AppRoutes = () => (
  <Suspense fallback={<RouteFallback />}>
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/login" element={<Login />} />
      <Route path="/team" element={<Team />} />
      <Route path="/book" element={<Booking />} />
      <Route path="/my-bookings" element={
        <ProtectedRoute>
          <MyBookings />
        </ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute>
          <Profile />
        </ProtectedRoute>
      } />
      <Route path="/dashboard" element={
        <ProtectedRoute adminOnly>
          <Dashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin/personnel" element={
        <ProtectedRoute adminOnly>
          <PersonnelManager />
        </ProtectedRoute>
      } />
      <Route path="/admin/create-service" element={
        <ProtectedRoute adminOnly>
          <CreateService />
        </ProtectedRoute>
      } />
      <Route path="/admin/manage-services" element={
        <ProtectedRoute adminOnly>
          <ManageServices />
        </ProtectedRoute>
      } />
      <Route path="/admin/reports" element={
        <ProtectedRoute adminOnly>
          <Reports />
        </ProtectedRoute>
      } />
      <Route path="/admin/customers" element={
        <ProtectedRoute adminOnly>
          <CustomerManagement />
        </ProtectedRoute>
      } />
      <Route path="/admin/audit" element={
        <ProtectedRoute adminOnly>
          <AuditLogs />
        </ProtectedRoute>
      } />
      <Route path="/admin/settings" element={
        <ProtectedRoute adminOnly>
          <Settings />
        </ProtectedRoute>
      } />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);

const App = () => (
  <ErrorBoundary fallbackTitle="Application error">
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ErrorBoundary fallbackTitle="Page failed to load">
              <AppRoutes />
            </ErrorBoundary>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
