"use client";

import React, { useState, useEffect, useCallback, Suspense, lazy } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfDay, endOfDay, isValid, parseISO, addMinutes } from "date-fns";
import { showSuccess, showError } from "@/utils/toast";
import { UserPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import OverviewDashboard from "@/components/admin/OverviewDashboard";
import BookingScheduler from "@/components/admin/BookingScheduler";
import ErrorBoundary from "@/components/ErrorBoundary";
import { walkinSchema } from "@/lib/schemas";

// PERF-002 / PERF-003 — lazy-load heavy admin modules inside dashboard views
const PersonnelManager = lazy(() => import("@/pages/admin/Personnel"));
const ManageServices = lazy(() => import("@/pages/admin/ManageServices"));
const CustomerManagement = lazy(() => import("@/pages/admin/Customers"));
const Reports = lazy(() => import("@/pages/admin/Reports"));
const AuditLogs = lazy(() => import("@/pages/admin/AuditLogs"));
const Settings = lazy(() => import("@/pages/admin/Settings"));

const ModuleFallback = () => (
  <div className="flex flex-col items-center justify-center h-64 bg-white rounded-[2.5rem]">
    <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" aria-hidden="true" />
    <p className="text-slate-400 font-bold">Loading module...</p>
  </div>
);

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const currentView = searchParams.get("view") || "overview";

  const [bookings, setBookings] = useState<any[]>([]);
  const [pendingBookings, setPendingBookings] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [personnel, setPersonnel] = useState<any[]>([]);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [showWalkinModal, setShowWalkinModal] = useState(false);

  const [walkinFormData, setWalkinFormData] = useState({
    name: "",
    phone: "",
    serviceId: "",
    staffId: "",
    startTime: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  const fetchDailySchedule = useCallback(async () => {
    setIsInitialLoad(true);
    try {
      const start = startOfDay(selectedDate).toISOString();
      const end = endOfDay(selectedDate).toISOString();

      const { data, error } = await supabase
        .from("bookings")
        .select(`
          *,
          profiles(full_name, avatar_url),
          services(name, duration_minutes, price),
          personnel(full_name)
        `)
        .gte("start_time", start)
        .lte("start_time", end)
        .order("start_time", { ascending: true });

      if (error) throw error;
      setBookings(data || []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Schedule load failed.";
      console.error("[Dashboard] Schedule Load Error:", message);
      showError(message);
      setBookings([]);
    } finally {
      setIsInitialLoad(false);
    }
  }, [selectedDate]);

  const fetchPendingRequests = useCallback(async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select(`
        *,
        profiles(full_name, avatar_url),
        services(name, duration_minutes, price),
        personnel(full_name, image_url)
      `)
      .eq("status", "PENDING")
      .order("created_at", { ascending: true });

    if (error) {
      showError(error.message || "Failed to load pending requests");
      return;
    }
    setPendingBookings(data || []);
  }, []);

  const fetchMetaResources = useCallback(async () => {
    const [servicesRes, personnelRes] = await Promise.all([
      supabase.from("services").select("*").eq("is_active", true),
      supabase.from("personnel").select("*").eq("is_active", true),
    ]);
    if (servicesRes.error) showError(servicesRes.error.message);
    else setServices(servicesRes.data || []);
    if (personnelRes.error) showError(personnelRes.error.message);
    else setPersonnel(personnelRes.data || []);
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("admin-realtime-v1")
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => {
        fetchDailySchedule();
        fetchPendingRequests();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchDailySchedule, fetchPendingRequests]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.all([fetchDailySchedule(), fetchPendingRequests(), fetchMetaResources()]);
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchDailySchedule, fetchPendingRequests, fetchMetaResources, currentView]);

  const registerWalkinBooking = async () => {
    const parsed = walkinSchema.safeParse(walkinFormData);
    if (!parsed.success) {
      showError(parsed.error.errors[0]?.message || "Invalid walk-in details");
      return;
    }

    const service = services.find((s) => s.id === parsed.data.serviceId);
    if (!service) {
      showError("Selected service was not found.");
      return;
    }

    const start = parseISO(parsed.data.startTime);
    if (!isValid(start)) {
      showError("Invalid start time selected.");
      return;
    }
    const end = addMinutes(start, service.duration_minutes);

    const { error } = await supabase.from("bookings").insert({
      customer_name: parsed.data.name,
      customer_phone: parsed.data.phone,
      service_id: parsed.data.serviceId,
      personnel_id: parsed.data.staffId,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      status: "CONFIRMED",
    });

    if (error) showError(error.message);
    else {
      showSuccess("Walk-in recorded successfully.");
      setShowWalkinModal(false);
      fetchDailySchedule();
    }
  };

  const handleStatusTransition = async (bookingId: string, newStatus: string) => {
    const { error } = await supabase
      .from("bookings")
      .update({ status: newStatus })
      .eq("id", bookingId);

    if (error) showError("Failed to update appointment status.");
    else {
      showSuccess(`Status updated to ${newStatus}`);
      fetchDailySchedule();
      fetchPendingRequests();
    }
  };

  const formatDateSafely = (dateStr: string, formatStr: string) => {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    return isValid(d) ? format(d, formatStr) : "Invalid Date";
  };

  const todayRevenue = bookings
    .filter((b) => b.status === "COMPLETED")
    .reduce((total, b) => total + (b.services?.price || 0), 0);

  const dashboardStats = {
    revenue: todayRevenue,
    bookingsCount: bookings.filter((b) => b.status === "CONFIRMED").length,
    onlineStaff: personnel.filter((p) => p.is_active).length,
  };

  const renderActiveModule = () => {
    if (isInitialLoad && currentView === "bookings") {
      return <ModuleFallback />;
    }

    const wrap = (node: React.ReactNode) => (
      <ErrorBoundary fallbackTitle="Module failed to load">
        <Suspense fallback={<ModuleFallback />}>{node}</Suspense>
      </ErrorBoundary>
    );

    switch (currentView) {
      case "overview":
        return (
          <OverviewDashboard
            stats={dashboardStats}
            pendingBookings={pendingBookings}
            onUpdateStatus={handleStatusTransition}
            safeFormat={formatDateSafely}
          />
        );
      case "bookings":
        return (
          <BookingScheduler
            bookings={bookings}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            onUpdateStatus={handleStatusTransition}
            safeFormat={formatDateSafely}
          />
        );
      case "team":
        return wrap(<PersonnelManager />);
      case "services":
        return wrap(<ManageServices />);
      case "customers":
        return wrap(<CustomerManagement />);
      case "reports":
        return wrap(<Reports />);
      case "audit":
        return wrap(<AuditLogs />);
      case "settings":
        return wrap(<Settings />);
      default:
        return (
          <OverviewDashboard
            stats={dashboardStats}
            pendingBookings={pendingBookings}
            onUpdateStatus={handleStatusTransition}
            safeFormat={formatDateSafely}
          />
        );
    }
  };

  const getViewTitle = () => {
    const titles: Record<string, string> = {
      overview: "Overview",
      bookings: "Daily Schedule",
      team: "Team Management",
      services: "Service Catalog",
      customers: "Client Database",
      reports: "Business Analytics",
      audit: "System Audit Logs",
      settings: "Global Configuration",
    };
    return titles[currentView] || "Admin Dashboard";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto p-6 md:p-12">
        <div className="space-y-12">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-8 pb-8 border-b">
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">{getViewTitle()}</h1>
              <p className="text-slate-500 font-medium mt-1 uppercase tracking-[0.2em] text-[10px]">
                Operations Console / {currentView}
              </p>
            </div>

            <Dialog open={showWalkinModal} onOpenChange={setShowWalkinModal}>
              <DialogTrigger asChild>
                <Button className="h-14 px-8 rounded-2xl gap-3 font-bold shadow-xl shadow-primary/20">
                  <UserPlus size={20} aria-hidden="true" /> Register Walk-in
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md rounded-[2.5rem] p-0 overflow-hidden border-none shadow-2xl">
                <div className="bg-primary p-8 text-white">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-black">Guest Registration</DialogTitle>
                  </DialogHeader>
                </div>
                <div className="p-8 space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <Label htmlFor="walkin-name" className="text-[10px] uppercase font-black text-slate-400 tracking-widest px-1">
                        Full Name
                      </Label>
                      <Input
                        id="walkin-name"
                        value={walkinFormData.name}
                        onChange={(e) => setWalkinFormData({ ...walkinFormData, name: e.target.value })}
                        className="h-12 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="walkin-phone" className="text-[10px] uppercase font-black text-slate-400 tracking-widest px-1">
                        Contact Phone
                      </Label>
                      <Input
                        id="walkin-phone"
                        value={walkinFormData.phone}
                        onChange={(e) => setWalkinFormData({ ...walkinFormData, phone: e.target.value })}
                        className="h-12 rounded-xl"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest px-1">
                          Selected Service
                        </Label>
                        <Select
                          value={walkinFormData.serviceId}
                          onValueChange={(v) => setWalkinFormData({ ...walkinFormData, serviceId: v })}
                        >
                          <SelectTrigger className="h-12 rounded-xl" aria-label="Select service">
                            <SelectValue placeholder="Pick service" />
                          </SelectTrigger>
                          <SelectContent>
                            {services.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest px-1">
                          Specialist
                        </Label>
                        <Select
                          value={walkinFormData.staffId}
                          onValueChange={(v) => setWalkinFormData({ ...walkinFormData, staffId: v })}
                        >
                          <SelectTrigger className="h-12 rounded-xl" aria-label="Select specialist">
                            <SelectValue placeholder="Pick staff" />
                          </SelectTrigger>
                          <SelectContent>
                            {personnel.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.full_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="walkin-time" className="text-[10px] uppercase font-black text-slate-400 tracking-widest px-1">
                        Arrival Time
                      </Label>
                      <Input
                        id="walkin-time"
                        type="datetime-local"
                        value={walkinFormData.startTime}
                        onChange={(e) => setWalkinFormData({ ...walkinFormData, startTime: e.target.value })}
                        className="h-12 rounded-xl"
                      />
                    </div>
                  </div>
                  <Button className="w-full h-14 rounded-2xl font-black" onClick={registerWalkinBooking}>
                    Finalize Booking
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </header>
          {renderActiveModule()}
        </div>
      </main>
    </div>
  );
}
