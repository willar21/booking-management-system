import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { showSuccess, showError } from "@/utils/toast";
import { User, Mail, Shield, Award, Calendar, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { profileUpdateSchema } from "@/lib/schemas";

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [completedSessions, setCompletedSessions] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile?.full_name) setFullName(profile.full_name);
  }, [profile?.full_name]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const fetchStats = async () => {
      const { count, error } = await supabase
        .from("bookings")
        .select("*", { count: "exact", head: true })
        .eq("customer_id", user.id)
        .eq("status", "COMPLETED");
      if (cancelled) return;
      if (error) {
        showError(error.message);
        return;
      }
      setCompletedSessions(count || 0);
    };
    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const parsed = profileUpdateSchema.safeParse({ fullName });
    if (!parsed.success) {
      showError(parsed.error.errors[0]?.message || "Invalid name");
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from("profiles")
      .update({ full_name: parsed.data.fullName, updated_at: new Date().toISOString() })
      .eq("id", user.id);

    if (error) showError(error.message);
    else {
      showSuccess("Profile updated successfully");
      await refreshProfile();
    }
    setLoading(false);
  };

  const loyaltyProgress = Math.min((completedSessions / 10) * 100, 100);
  const nextMilestone = 10 - (completedSessions % 10);

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="icon" aria-label="Go back home"><ChevronLeft aria-hidden="true" /></Button>
            </Link>
            <h1 className="text-3xl font-bold">Account</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-6">
            <Card className="text-center p-6 border-none shadow-sm">
              <Avatar className="w-24 h-24 mx-auto mb-4 border-4 border-white shadow-xl">
                <AvatarFallback className="text-3xl bg-primary text-white">
                  {profile?.full_name?.[0] || "?"}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-xl font-bold">{profile?.full_name}</h2>
              <p className="text-slate-500 text-sm mb-6 italic">{user?.email}</p>
              <Badge variant="outline" className="border-primary/20 text-primary">
                {profile?.role === 'admin' ? 'Administrator' : 'Premium Client'}
              </Badge>
            </Card>

            <Card className="p-6 border-none shadow-sm">
              <h3 className="font-bold mb-4 flex items-center gap-2">
                <Award className="text-yellow-500" size={18} /> Loyalty Program
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Sessions Completed</span>
                  <span className="font-bold">{completedSessions}</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-primary h-full transition-all duration-1000" style={{ width: `${loyaltyProgress}%` }}></div>
                </div>
                <p className="text-[10px] text-slate-400 text-center">
                  {completedSessions >= 10 ? "You've reached VIP status!" : `Book ${nextMilestone} more sessions for your VIP gift!`}
                </p>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle>Personal Details</CardTitle>
                <CardDescription>Keep your profile information up to date.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdate} className="space-y-6">
                  <div className="space-y-2">
                    <Label>Email (Private)</Label>
                    <Input disabled value={user?.email || ""} className="bg-slate-50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input 
                      value={fullName} 
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your name"
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Updating..." : "Save Changes"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Link to="/my-bookings">
                <Button variant="outline" className="w-full h-24 flex flex-col gap-2 rounded-2xl bg-white border-none shadow-sm hover:shadow-md transition-all">
                  <Calendar size={24} className="text-primary" />
                  <span>My Appointments</span>
                </Button>
              </Link>
              <Link to="/book">
                <Button variant="outline" className="w-full h-24 flex flex-col gap-2 rounded-2xl bg-white border-none shadow-sm hover:shadow-md transition-all">
                  <Shield size={24} className="text-primary" />
                  <span>New Booking</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}