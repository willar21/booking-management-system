"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Bell, Info, AlertTriangle, CheckCircle } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function NotificationCenter() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const fetchNotifications = async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (cancelled) return;
      if (error) {
        console.error("[Notifications]", error.message);
        return;
      }
      if (data) {
        setNotifications(data);
        setUnreadCount(data.filter(n => !n.is_read).length);
      }
    };

    fetchNotifications();
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
      () => fetchNotifications())
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user]);

  const markAsRead = async () => {
    if (unreadCount > 0 && user) {
      await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id);
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

  if (!user) return null;

  return (
    <Popover onOpenChange={(open) => open && markAsRead()}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}>
          <Bell size={20} aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse" aria-hidden="true" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 rounded-2xl border-none shadow-2xl overflow-hidden" align="end">
        <div className="bg-primary p-4 text-white font-bold flex justify-between items-center">
          <span>Notifications</span>
          <Badge variant="secondary" className="bg-white/20 text-white">{unreadCount} New</Badge>
        </div>
        <div className="max-h-[400px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">All caught up!</div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className={`p-4 border-b flex gap-3 transition-colors ${!n.is_read ? 'bg-slate-50' : 'bg-white'}`}>
                <div className="mt-1">
                  {n.type === 'no_show' ? <AlertTriangle className="text-amber-500" size={16}/> : <CheckCircle className="text-green-500" size={16}/>}
                </div>
                <div>
                  <p className="text-sm font-bold">{n.title}</p>
                  <p className="text-xs text-slate-500 mb-1">{n.message}</p>
                  <p className="text-[10px] text-slate-400">{format(new Date(n.created_at), "MMM d, h:mm a")}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}