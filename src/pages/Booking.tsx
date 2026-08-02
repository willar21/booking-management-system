"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Clock, Check, ArrowRight, ArrowLeft, User, Search, ShieldAlert, Zap, Scissors, Calendar as CalendarIcon } from "lucide-react";
import { format, addMinutes, startOfDay, addHours, parseISO, isAfter, isValid } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { showSuccess, showError } from "@/utils/toast";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import Navbar from "@/components/Navbar";
import { intervalsOverlap } from "@/lib/bookingSlots";
import { guestBookingSchema } from "@/lib/schemas";

/**
 * Multi-Step Booking Page
 * 
 * This component handles the complex flow of scheduling an appointment.
 * The flow consists of:
 * 1. Service Selection: Browse and filter available treatments.
 * 2. Staff Selection: Pick a specialist based on the service requirements.
 * 3. Date & Time Selection: Choose an available slot calculated in real-time.
 * 4. Identity Verification: Provide guest details or verify profile.
 * 5. Final Confirmation: Review and commit the booking to the database.
 */

export default function Booking() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get("serviceId");

  // Flow Control
  const [step, setStep] = useState(1);
  
  // Data State
  const [services, setServices] = useState<any[]>([]);
  const [personnel, setPersonnel] = useState<any[]>([]);
  
  // User Selection State
  const [selectedService, setSelectedService] = useState<any>(null);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [bookedSlots, setBookedSlots] = useState<any[]>([]);
  
  // UI & Logic State
  const [loading, setLoading] = useState(false);
  const [isAdminOverride, setIsAdminOverride] = useState(false);
  const [guestInfo, setGuestInfo] = useState({ name: "", email: "", phone: "" });
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  /**
   * Fetch all active services on component mount.
   */
  useEffect(() => {
    let cancelled = false;
    const fetchServices = async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .neq("is_active", false);
      if (cancelled) return;
      if (error) {
        showError(error.message || "Failed to load services");
        return;
      }
      if (data) setServices(data);
    };
    fetchServices();
    return () => { cancelled = true; };
  }, []);

  /**
   * Handle deep-linking to a specific service.
   */
  useEffect(() => {
    if (preselectedServiceId && services.length > 0) {
      const service = services.find(s => s.id === preselectedServiceId);
      if (service) {
        setSelectedService(service);
        setStep(2);
      }
    }
  }, [preselectedServiceId, services]);

  /**
   * Fetch applicable personnel whenever a service is selected.
   */
  useEffect(() => {
    if (!selectedService) return;
    let cancelled = false;
    const fetchPersonnel = async () => {
      const { data, error } = await supabase
        .from("personnel")
        .select("*")
        .eq("role_type", selectedService.required_role)
        .eq("is_active", true);
      if (cancelled) return;
      if (error) {
        showError(error.message || "Failed to load specialists");
        return;
      }
      if (data) setPersonnel(data);
    };
    fetchPersonnel();
    if (step === 1) setStep(2);
    return () => { cancelled = true; };
  }, [selectedService]);

  /**
   * Fetch existing bookings for the selected staff and date
   * to calculate availability.
   */
  useEffect(() => {
    let cancelled = false;
    const fetchBookedSlots = async () => {
      if (!selectedDate || !selectedStaff) return;
      const start = startOfDay(selectedDate).toISOString();
      const end = addMinutes(startOfDay(selectedDate), 1440).toISOString();

      // Prefer RPC (no PII) when RLS migration is applied; fall back to direct select
      const { data: rpcData, error: rpcError } = await supabase.rpc("get_personnel_busy_slots", {
        p_personnel_id: selectedStaff.id,
        p_day_start: start,
        p_day_end: end,
      });

      if (cancelled) return;

      if (!rpcError && rpcData) {
        setBookedSlots(rpcData);
        return;
      }

      const { data, error } = await supabase
        .from("bookings")
        .select("start_time, end_time")
        .eq("personnel_id", selectedStaff.id)
        .gte("start_time", start)
        .lte("start_time", end)
        .in("status", ["CONFIRMED", "PENDING"]);

      if (cancelled) return;
      if (error) {
        showError(error.message || "Failed to load availability");
        return;
      }
      if (data) setBookedSlots(data);
    };
    fetchBookedSlots();
    return () => { cancelled = true; };
  }, [selectedDate, selectedStaff]);

  /**
   * Slot Generation Algorithm
   * 
   * Calculates available appointment slots based on:
   * 1. Staff working hours.
   * 2. Service duration + buffer time.
   * 3. Existing bookings in the database.
   * 4. Current time (to prevent booking in the past).
   */
  const generateSlots = () => {
    if (!selectedDate || !selectedService || !selectedStaff) return [];

    // Respect staff working days unless admin override is on
    const dayName = format(selectedDate, "EEEE");
    const workingDays: string[] = selectedStaff.working_days || [];
    if (!isAdminOverride && workingDays.length > 0 && !workingDays.includes(dayName)) {
      return [];
    }
    
    const slots = [];
    const [startH, startM] = (selectedStaff.work_start || "09:00").split(':').map(Number);
    const [endH, endM] = (selectedStaff.work_end || "17:00").split(':').map(Number);
    
    let current = addMinutes(addHours(startOfDay(selectedDate), startH), startM);
    const end = addMinutes(addHours(startOfDay(selectedDate), endH), endM);

    while (current < end) {
      const slotEnd = addMinutes(current, selectedService.duration_minutes + (selectedService.buffer_minutes || 0));
      if (slotEnd > end) break;

      const isPast = !isAfter(current, new Date());
      
      // Interval overlap: slot starts before booking ends AND slot ends after booking starts
      const isBooked = bookedSlots.some(booking => {
        const bStart = parseISO(booking.start_time);
        const bEnd = parseISO(booking.end_time);
        return intervalsOverlap(current, slotEnd, bStart, bEnd);
      });

      slots.push({ 
        time: current.toISOString(), 
        available: isAdminOverride ? true : (!isBooked && !isPast),
        isConflict: isBooked && isAdminOverride // Special indicator for admins using override
      });

      // Increment by 30-minute intervals for the schedule grid
      current = addMinutes(current, 30); 
    }
    return slots;
  };

  /**
   * Booking Submission
   * Commits the selected slot to the database.
   */
  const handleBookingSubmission = async () => {
    if (!selectedSlot) return;
    if (!user) {
      const parsed = guestBookingSchema.safeParse(guestInfo);
      if (!parsed.success) {
        showError(parsed.error.errors[0]?.message || "Please provide your name and phone number.");
        setStep(4);
        return;
      }
    }
    setLoading(true);
    const startTime = parseISO(selectedSlot);
    const endTime = addMinutes(startTime, selectedService.duration_minutes);

    try {
      const { error } = await supabase.from("bookings").insert({
        customer_id: user?.id ?? null,
        customer_name: user ? null : guestInfo.name.trim(),
        customer_email: user ? null : (guestInfo.email.trim() || null),
        customer_phone: user ? null : guestInfo.phone.trim(),
        service_id: selectedService.id,
        personnel_id: selectedStaff.id,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        status: "CONFIRMED"
      });

      if (error) throw error;
      showSuccess("Appointment booked successfully!");
      
      // Redirect based on user permissions
      navigate(profile?.role === 'admin' ? "/dashboard" : (user ? "/my-bookings" : "/"));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Booking failed.";
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  const formatDisplayTime = (dateStr: string | null, formatStr: string) => {
    if (!dateStr) return "N/A";
    const d = parseISO(dateStr);
    return isValid(d) ? format(d, formatStr) : "Invalid Time";
  };

  // Filtering Logic
  const categories = ["All", ...Array.from(new Set(services.map(s => s.category)))];
  const filteredServices = services.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === "All" || s.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="py-12 px-4 max-w-5xl mx-auto">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Secure Your Slot</h1>
          
          {profile?.role === 'admin' && (
            <div className="mt-4 flex items-center justify-center gap-4 bg-amber-50 p-4 rounded-2xl border border-amber-100 max-w-sm mx-auto">
              <ShieldAlert size={20} className="text-amber-600" />
              <div className="flex-1 text-left">
                <Label htmlFor="override" className="text-amber-800 font-bold">Admin Override</Label>
                <p className="text-[10px] text-amber-700">Allow booking over existing slots</p>
              </div>
              <Switch id="override" checked={isAdminOverride} onCheckedChange={setIsAdminOverride} />
            </div>
          )}

          {selectedService && (
            <div className="mt-8 flex flex-wrap justify-center gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
              <Badge variant="outline" className="bg-white px-4 py-2 flex items-center gap-2 border-slate-200">
                <Scissors size={14} className="text-primary" />
                <span className="font-bold">{selectedService.name}</span>
              </Badge>
              {selectedStaff && (
                <Badge variant="outline" className="bg-white px-4 py-2 flex items-center gap-2 border-slate-200">
                  <User size={14} className="text-primary" />
                  <span className="font-bold">{selectedStaff.full_name}</span>
                </Badge>
              )}
              {selectedSlot && (
                <Badge variant="outline" className="bg-white px-4 py-2 flex items-center gap-2 border-slate-200">
                  <CalendarIcon size={14} className="text-primary" />
                  <span className="font-bold">{formatDisplayTime(selectedSlot, "MMM d, h:mm a")}</span>
                </Badge>
              )}
            </div>
          )}

          <div className="flex justify-center gap-2 mt-8">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className={`w-3 h-3 rounded-full transition-all duration-300 ${step >= i ? 'bg-primary w-6' : 'bg-slate-200'}`} />
            ))}
          </div>
        </header>

        {step === 1 && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <Input placeholder="Search services..." className="pl-10 h-12 rounded-xl" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {categories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    className={`inline-flex items-center rounded-full border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeCategory === cat
                        ? "bg-primary text-primary-foreground border-transparent"
                        : "bg-background text-foreground"
                    }`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServices.length === 0 ? (
                <p className="text-center text-slate-500 col-span-full py-12">No services found.</p>
              ) : filteredServices.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  className="text-left cursor-pointer group hover:shadow-xl border-none shadow-sm transition-all overflow-hidden bg-white rounded-[2rem] w-full"
                  onClick={() => setSelectedService(service)}
                >
                  <div className="h-48 overflow-hidden relative bg-slate-50">
                    {service.image_url ? (
                      <img src={service.image_url} alt={service.name} className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-100">
                        <Scissors className="text-slate-300" size={40} aria-hidden="true" />
                      </div>
                    )}
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-white/90 text-primary hover:bg-white border-none shadow-sm font-bold">Ksh {service.price}</Badge>
                    </div>
                  </div>
                  <div className="p-5">
                    <Badge variant="secondary" className="w-fit mb-2">{service.category}</Badge>
                    <h3 className="text-xl font-semibold">{service.name}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{service.description}</p>
                    <div className="pt-4 flex items-center gap-4 text-xs font-bold text-slate-400 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5"><Clock size={14} className="text-primary" aria-hidden="true" /> {service.duration_minutes} MIN</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-center">Select your {selectedService.required_role}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {personnel.length === 0 ? (
                <p className="text-center text-slate-500 col-span-full py-8">No specialists available for this service.</p>
              ) : personnel.map(staff => (
                <button
                  key={staff.id}
                  type="button"
                  className={`cursor-pointer p-6 flex items-center gap-4 border-none shadow-sm transition-all rounded-[2rem] w-full text-left ${selectedStaff?.id === staff.id ? 'ring-2 ring-primary bg-primary/5' : 'bg-white hover:bg-slate-50'}`}
                  onClick={() => setSelectedStaff(staff)}
                >
                  <Avatar className="w-20 h-20 border-2 border-white shadow-md bg-slate-50">
                    {staff.image_url ? <img src={staff.image_url} alt="" className="object-contain w-full h-full" /> : <AvatarFallback className="bg-primary text-white">{staff.full_name[0]}</AvatarFallback>}
                  </Avatar>
                  <div>
                    <h3 className="font-bold text-lg">{staff.full_name}</h3>
                    <p className="text-sm text-slate-500">{staff.role_type}</p>
                  </div>
                </button>
              ))}
            </div>
            <div className="flex justify-between pt-8">
              <Button variant="ghost" onClick={() => setStep(1)} className="rounded-xl"><ArrowLeft size={18} className="mr-2"/> Back</Button>
              <Button disabled={!selectedStaff} onClick={() => setStep(3)} className="h-12 px-8 rounded-xl font-bold">Next</Button>
            </div>
          </div>
        )}

        {step >= 3 && (
           <div className="max-w-4xl mx-auto space-y-8">
            {step === 3 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100">
                <div className="space-y-4">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2 px-2"><CalendarIcon size={18} /> Select Date</h3>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    disabled={(date) => {
                      if (!isAdminOverride && date < startOfDay(new Date())) return true;
                      const workingDays: string[] = selectedStaff?.working_days || [];
                      if (!isAdminOverride && workingDays.length > 0) {
                        return !workingDays.includes(format(date, "EEEE"));
                      }
                      return false;
                    }}
                    className="rounded-2xl border"
                  />
                </div>
                <div className="space-y-6">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2 px-2"><Clock size={18} /> Available Slots</h3>
                  <div className="grid grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {generateSlots().length === 0 ? (
                      <p className="col-span-3 text-sm text-slate-500 py-8 text-center">No available slots for this day.</p>
                    ) : generateSlots().map((slot, i) => (
                      <Button 
                        key={i} 
                        variant={selectedSlot === slot.time ? "default" : "outline"} 
                        className={`h-14 rounded-2xl relative transition-all ${selectedSlot === slot.time ? 'scale-105 shadow-lg' : ''} ${slot.isConflict ? 'border-amber-500 text-amber-700' : ''}`} 
                        disabled={!slot.available} 
                        onClick={() => setSelectedSlot(slot.time)}
                        aria-label={`Select ${formatDisplayTime(slot.time, "h:mm a")}`}
                      >
                        {formatDisplayTime(slot.time, "h:mm a")}
                        {slot.isConflict && <Zap size={10} className="absolute top-1 right-1 text-amber-500" aria-hidden="true" />}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 4 && !user && (
              <div className="max-w-md mx-auto">
                <Card className="p-8 rounded-[2rem] shadow-xl border-none bg-white">
                  <CardTitle className="mb-6 text-2xl font-black">Guest Details</CardTitle>
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <Label className="text-xs font-black uppercase text-slate-400 tracking-widest">Full Name</Label>
                      <Input value={guestInfo.name} onChange={e => setGuestInfo({...guestInfo, name: e.target.value})} placeholder="e.g. John Doe" className="h-12 rounded-xl" required />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-black uppercase text-slate-400 tracking-widest">Phone Number</Label>
                      <Input value={guestInfo.phone} onChange={e => setGuestInfo({...guestInfo, phone: e.target.value})} placeholder="+254..." className="h-12 rounded-xl" required />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-black uppercase text-slate-400 tracking-widest">Email (Optional)</Label>
                      <Input type="email" value={guestInfo.email} onChange={e => setGuestInfo({...guestInfo, email: e.target.value})} placeholder="you@example.com" className="h-12 rounded-xl" />
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {step === 5 && (
              <div className="max-w-md mx-auto">
                <Card className="overflow-hidden border-none shadow-2xl rounded-[2.5rem] bg-white">
                  <div className={`${isAdminOverride ? 'bg-amber-600' : 'bg-primary'} p-12 text-center text-white transition-colors`}>
                    <div className="mx-auto w-20 h-20 bg-white rounded-full flex items-center justify-center mb-4">
                      <Check className="text-primary" size={40} />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight">{isAdminOverride ? 'Confirm Override' : 'Final Step'}</h2>
                  </div>
                  <CardContent className="p-10 space-y-5">
                    <div className="space-y-4">
                      <div className="flex justify-between py-3 border-b border-slate-50">
                        <span className="text-slate-500 font-medium">Service</span>
                        <span className="font-bold text-slate-900">{selectedService.name}</span>
                      </div>
                      <div className="flex justify-between py-3 border-b border-slate-50">
                        <span className="text-slate-500 font-medium">Specialist</span>
                        <span className="font-bold text-slate-900">{selectedStaff.full_name}</span>
                      </div>
                      <div className="flex justify-between py-3 border-b border-slate-50">
                        <span className="text-slate-500 font-medium">Time</span>
                        <span className="font-bold text-slate-900">{formatDisplayTime(selectedSlot, "PPPP p")}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-6">
                      <span className="text-xl font-bold">Total</span>
                      <span className="text-4xl font-black text-primary">Ksh {selectedService.price}</span>
                    </div>
                    <Button className="w-full h-14 rounded-2xl font-black text-lg shadow-xl shadow-primary/20 mt-8" onClick={handleBookingSubmission} disabled={loading}>
                      {loading ? "Booking..." : "Confirm Now"}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {step < 5 && (
              <div className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(step - 1)} className="rounded-xl">Back</Button>
                <Button
                  disabled={
                    (step === 3 && !selectedSlot) ||
                    (step === 4 && !user && (!guestInfo.name.trim() || !guestInfo.phone.trim()))
                  }
                  onClick={() => setStep(step === 3 && user ? 5 : step + 1)}
                  className="h-12 px-8 rounded-xl font-bold"
                >
                  Next
                </Button>
              </div>
            )}
           </div>
        )}
      </div>
    </div>
  );
}