import React, { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Shield } from "lucide-react";
import { showError } from "@/utils/toast";
import { FetchState } from "@/components/FetchState";

export default function AuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from("audit_logs")
      .select(`
          *,
          performed_by_profile:profiles(full_name)
        `)
      .order("created_at", { ascending: false })
      .limit(100);

    if (fetchError) {
      setError(fetchError.message);
      showError(fetchError.message);
      setLogs([]);
    } else {
      setLogs(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from("audit_logs")
        .select(`
          *,
          performed_by_profile:profiles(full_name)
        `)
        .order("created_at", { ascending: false })
        .limit(100);
      if (cancelled) return;
      if (fetchError) {
        setError(fetchError.message);
        showError(fetchError.message);
        setLogs([]);
      } else {
        setLogs(data || []);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Shield className="text-primary" aria-hidden="true" /> System Audit Trail
          </h1>
          <p className="text-slate-500">Immutable record of all booking modifications and administrative actions.</p>
        </div>
      </div>

      <Card className="border-none shadow-sm">
        <FetchState
          loading={loading}
          error={error}
          empty={!loading && !error && logs.length === 0}
          emptyMessage="No audit events yet."
          onRetry={fetchLogs}
        >
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id} className="text-sm">
                  <TableCell className="text-slate-500">
                    {format(new Date(log.created_at), "MMM d, HH:mm:ss")}
                  </TableCell>
                  <TableCell className="font-medium">
                    {log.performed_by_profile?.full_name || "System/Guest"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={log.action === "DELETE" ? "destructive" : "outline"}>{log.action}</Badge>
                  </TableCell>
                  <TableCell className="capitalize">{log.entity_type}</TableCell>
                  <TableCell>
                    <div className="max-w-md truncate text-slate-400">{JSON.stringify(log.details)}</div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </FetchState>
      </Card>
    </div>
  );
}
