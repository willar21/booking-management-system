"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, Users, Info, Scissors, Clock, Phone, Mail, User, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface OverviewDashboardProps {
  stats: any;
  pendingBookings: any[];
  onUpdateStatus: (id: string, status: string) => void;
  safeFormat: (dateStr: string, formatStr: string) => string;
}

export default function OverviewDashboard({ stats, pendingBookings, onUpdateStatus, safeFormat }: OverviewDashboardProps) {
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-xl bg-white rounded-[2rem] overflow-hidden group hover:ring-2 hover:ring-primary/10 transition-all">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-xs font-black uppercase text-slate-400 tracking-widest">Revenue (Today)</CardTitle>
              <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
                <DollarSign size={20} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">Ksh {stats.revenue.toLocaleString()}</div>
            <p className="text-xs text-slate-500 mt-2 flex items-center gap-1"><TrendingUp size={12} className="text-green-500" /> +12% from yesterday</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl bg-white rounded-[2rem] overflow-hidden group hover:ring-2 hover:ring-primary/10 transition-all">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-xs font-black uppercase text-slate-400 tracking-widest">Active Schedule</CardTitle>
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Clock size={20} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">{stats.bookingsCount} Sessions</div>
            <p className="text-xs text-slate-500 mt-2">Upcoming appointments today</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl bg-white rounded-[2rem] overflow-hidden group hover:ring-2 hover:ring-primary/10 transition-all">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-xs font-black uppercase text-slate-400 tracking-widest">Team Online</CardTitle>
              <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                <Users size={20} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">{stats.onlineStaff} Active</div>
            <p className="text-xs text-slate-500 mt-2">Specialists currently clocked in</p>
          </CardContent>
        </Card>
      </div>

      {pendingBookings.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 animate-pulse">
              <Info size={18} />
            </div>
            <h2 className="text-xl font-bold">Action Required: Pending Approvals</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingBookings.map(b => (
              <Card key={b.id} className="border-none shadow-xl bg-white rounded-[2rem] overflow-hidden ring-2 ring-amber-100">
                <div className="p-6 bg-amber-50/50 border-b border-amber-100 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10 ring-2 ring-white shadow-sm">
                      <AvatarImage src={b.profiles?.avatar_url} />
                      <AvatarFallback className="bg-amber-100 text-amber-700 font-bold">{b.profiles?.full_name?.[0] || b.customer_name?.[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-slate-900">{b.profiles?.full_name || b.customer_name}</p>
                      <p className="text-[10px] text-amber-600 uppercase font-black tracking-widest">Customer Profile</p>
                    </div>
                  </div>
                  <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none">Pending</Badge>
                </div>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-slate-600">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-primary"><Scissors size={14}/></div>
                      <div className="text-sm">
                        <p className="font-bold">{b.services?.name}</p>
                        <p className="text-xs text-slate-400">Duration: {b.services?.duration_minutes} min</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-slate-600">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-primary"><User size={14}/></div>
                      <div className="text-sm">
                        <p className="font-bold">Pref: {b.personnel?.full_name}</p>
                        <p className="text-xs text-slate-400">Chosen Specialist</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-slate-600">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-primary"><Clock size={14}/></div>
                      <div className="text-sm">
                        <p className="font-bold">{safeFormat(b.start_time, "MMM do, h:mm a")}</p>
                        <p className="text-xs text-slate-400">Requested Slot</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-50 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium"><Phone size={12} className="text-slate-400" /> {b.customer_phone || 'No phone'}</div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium"><Mail size={12} className="text-slate-400" /> {b.customer_email || b.profiles?.email || 'No email'}</div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button className="flex-1 rounded-xl h-12 bg-green-600 hover:bg-green-700 shadow-lg shadow-green-100 font-bold" onClick={() => onUpdateStatus(b.id, 'CONFIRMED')}>
                      <CheckCircle2 size={16} className="mr-2" /> Confirm
                    </Button>
                    <Button variant="ghost" className="flex-1 rounded-xl h-12 text-red-500 hover:bg-red-50 font-bold" onClick={() => onUpdateStatus(b.id, 'CANCELLED')}>
                      <XCircle size={16} className="mr-2" /> Decline
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}