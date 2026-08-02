import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, Scissors, DollarSign, Calendar } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { subDays, startOfDay } from "date-fns";
import { showError } from "@/utils/toast";

export default function Reports() {
  const [range, setRange] = useState("30");
  const [stats, setStats] = useState<any>({
    totalRevenue: 0,
    totalBookings: 0,
    activeStaff: 0,
    popularServices: [],
    staffUtilization: []
  });

  useEffect(() => {
    let cancelled = false;
    const fetchStats = async () => {
      const startDate = startOfDay(subDays(new Date(), parseInt(range))).toISOString();

      const { data: bookings, error: bookingsError } = await supabase
        .from("bookings")
        .select("*, services(name, price), personnel(full_name)")
        .in("status", ["CONFIRMED", "COMPLETED"])
        .gte("start_time", startDate);

      if (cancelled) return;

      if (bookingsError) {
        showError(bookingsError.message || "Failed to load analytics");
        return;
      }

      const { count: staffCount, error: staffError } = await supabase
        .from("personnel")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);

      if (cancelled) return;
      if (staffError) showError(staffError.message);

      if (bookings) {
        const revenue = bookings.reduce((acc, b) => acc + (b.services?.price || 0), 0);

        const serviceCounts = bookings.reduce((acc: Record<string, number>, b) => {
          const name = b.services?.name || "Unknown";
          acc[name] = (acc[name] || 0) + 1;
          return acc;
        }, {});
        const popularServices = Object.entries(serviceCounts).map(([name, value]) => ({ name, value }));

        const staffCounts = bookings.reduce((acc: Record<string, number>, b) => {
          const name = b.personnel?.full_name || "Unknown";
          acc[name] = (acc[name] || 0) + 1;
          return acc;
        }, {});
        const staffUtilization = Object.entries(staffCounts).map(([name, value]) => ({ name, value }));

        setStats({
          totalRevenue: revenue,
          totalBookings: bookings.length,
          activeStaff: staffCount || 0,
          popularServices,
          staffUtilization,
        });
      }
    };
    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [range]);

  const COLORS = ['#0f172a', '#334155', '#64748b', '#94a3b8', '#cbd5e1'];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Business Analytics</h1>
          <p className="text-slate-500">Track performance metrics and customer satisfaction.</p>
        </div>
        <div className="flex items-center gap-3">
          <Calendar size={18} className="text-slate-400" />
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 Days</SelectItem>
              <SelectItem value="30">Last 30 Days</SelectItem>
              <SelectItem value="90">Last 90 Days</SelectItem>
              <SelectItem value="365">Last Year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign size={16} className="text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Ksh {stats.totalRevenue.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Bookings</CardTitle>
            <TrendingUp size={16} className="text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalBookings}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Staff</CardTitle>
            <Users size={16} className="text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeStaff}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Top Service</CardTitle>
            <Scissors size={16} className="text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate text-primary">{stats.popularServices[0]?.name || 'N/A'}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Service Popularity</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.popularServices}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.popularServices.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Staff Utilization</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.staffUtilization}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="value" fill="#0f172a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}