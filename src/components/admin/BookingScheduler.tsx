"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, CheckCircle2, UserX, XCircle, Calendar, AlertCircle } from "lucide-react";
import { format, subDays, addDays, isValid } from "date-fns";

interface BookingSchedulerProps {
  bookings: any[];
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  onUpdateStatus: (id: string, status: string) => void;
  safeFormat: (dateStr: string, formatStr: string) => string;
}

export default function BookingScheduler({ bookings, selectedDate, onDateChange, onUpdateStatus, safeFormat }: BookingSchedulerProps) {
  return (
    <div className="bg-white rounded-[2.5rem] border-none shadow-2xl ring-1 ring-slate-100 overflow-hidden">
      <div className="p-8 border-b flex flex-col sm:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-6">
          <Button variant="outline" size="icon" className="rounded-full w-12 h-12 border-slate-200 hover:bg-slate-50" onClick={() => onDateChange(subDays(selectedDate, 1))} aria-label="Previous day">
            <ChevronLeft aria-hidden="true" />
          </Button>
          <div className="text-center min-w-[160px]">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] mb-1">Schedule For</p>
            <div className="text-2xl font-black text-primary">{isValid(selectedDate) ? format(selectedDate, "MMMM do, yyyy") : "Today"}</div>
          </div>
          <Button variant="outline" size="icon" className="rounded-full w-12 h-12 border-slate-200 hover:bg-slate-50" onClick={() => onDateChange(addDays(selectedDate, 1))} aria-label="Next day">
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <Button variant="secondary" className="rounded-full px-8 h-12 font-bold shadow-sm" onClick={() => onDateChange(new Date())}>
          Back to Today
        </Button>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow>
              <TableHead className="pl-8 py-4">Time</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Specialist</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right pr-8">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.map(b => (
              <TableRow key={b.id} className={`group hover:bg-slate-50/50 transition-colors ${b.status === 'PENDING' ? 'bg-amber-50/30' : ''}`}>
                <TableCell className="pl-8 py-6 font-black text-primary">{safeFormat(b.start_time, "h:mm a")}</TableCell>
                <TableCell>
                  <div className="font-bold text-slate-900">{b.profiles?.full_name || b.customer_name}</div>
                  <div className="text-[10px] text-slate-400 tracking-tight font-medium uppercase">{b.customer_phone || 'No phone'}</div>
                </TableCell>
                <TableCell>
                  <div className="text-sm font-bold text-slate-700">{b.services?.name}</div>
                  <div className="text-[10px] text-slate-400">{b.services?.duration_minutes} min duration</div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="bg-white rounded-full px-4 py-1 border-slate-200 text-slate-600 font-bold">
                    {b.personnel?.full_name}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={
                      b.status === 'COMPLETED' ? 'default' : 
                      b.status === 'CANCELLED' ? 'destructive' : 
                      b.status === 'PENDING' ? 'outline' : 'outline'
                    }
                    className={`rounded-full px-4 ${b.status === 'PENDING' ? 'border-amber-200 text-amber-700 bg-amber-50' : ''}`}
                  >
                    {b.status === 'PENDING' && <AlertCircle size={10} className="mr-1" />}
                    {b.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right pr-8">
                    <div className="flex justify-end gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                    {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-green-600 hover:bg-green-50 rounded-xl h-10 w-10 p-0" 
                        onClick={() => onUpdateStatus(b.id, 'CONFIRMED')}
                        aria-label="Confirm appointment"
                        title="Confirm/Verify"
                      >
                        <CheckCircle2 size={20} aria-hidden="true" />
                      </Button>
                    )}
                    {b.status === 'CONFIRMED' && (
                      <>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="text-blue-600 hover:bg-blue-50 rounded-xl h-10 w-10 p-0" 
                          onClick={() => onUpdateStatus(b.id, 'COMPLETED')}
                          aria-label="Mark completed"
                          title="Complete"
                        >
                          <CheckCircle2 size={20} aria-hidden="true" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="text-amber-600 hover:bg-amber-50 rounded-xl h-10 w-10 p-0" 
                          onClick={() => onUpdateStatus(b.id, 'NO_SHOW')}
                          aria-label="Mark no show"
                          title="No Show"
                        >
                          <UserX size={20} aria-hidden="true" />
                        </Button>
                      </>
                    )}
                    {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-red-600 hover:bg-red-50 rounded-xl h-10 w-10 p-0" 
                        onClick={() => onUpdateStatus(b.id, 'CANCELLED')}
                        aria-label="Cancel appointment"
                        title="Cancel/Decline"
                      >
                        <XCircle size={20} aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {bookings.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-64 text-center">
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <Calendar size={32} className="opacity-20 mb-2" />
                    <p className="font-bold">No sessions scheduled for this date.</p>
                    <p className="text-xs">Quiet day ahead. Take a break!</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}