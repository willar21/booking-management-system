import React, { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, User, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FetchState } from "@/components/FetchState";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
import { logger } from "@/lib/logger";
import type { Profile } from "@/types/domain";
import { VirtualList } from "@/components/VirtualList";

async function fetchCustomers(): Promise<Profile[]> {
  const { data, error } = await supabase.from("profiles").select("*").order("full_name");
  if (error) throw error;
  return (data || []) as Profile[];
}

export default function CustomerManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 300);

  const { data: customers = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["profiles", "customers"],
    queryFn: fetchCustomers,
    retry: 2,
  });

  if (isError) logger.error("Failed to load customers", error);

  const filteredCustomers = customers.filter((c) =>
    c.full_name?.toLowerCase().includes(debouncedSearch.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Client Reliability Index</h1>
          <p className="text-slate-500">Monitor booking history and identify high-risk (no-show) clients.</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} aria-hidden="true" />
          <Input
            placeholder="Search clients..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search clients"
          />
        </div>
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <FetchState
          loading={isLoading}
          error={isError ? (error instanceof Error ? error.message : "Failed to load clients") : null}
          empty={!isLoading && !isError && filteredCustomers.length === 0}
          emptyMessage={debouncedSearch ? "No clients match your search." : "No clients found."}
          onRetry={() => refetch()}
        >
          <div className="grid grid-cols-5 gap-2 px-6 py-3 bg-slate-50 text-xs font-bold uppercase text-slate-500">
            <span className="col-span-2">Customer</span>
            <span>Loyalty</span>
            <span>Visits / No-Shows</span>
            <span className="text-right">Reliability</span>
          </div>
          <VirtualList
            items={filteredCustomers}
            estimateSize={72}
            height={560}
            getKey={(c) => c.id}
            renderItem={(customer) => (
              <div className="grid grid-cols-5 gap-2 px-6 py-4 border-b items-center hover:bg-slate-50/50">
                <div className="col-span-2 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/5 flex items-center justify-center text-primary font-bold">
                    {customer.full_name?.[0] || <User size={18} aria-hidden="true" />}
                  </div>
                  <div>
                    <div className="font-bold">{customer.full_name || "Unknown"}</div>
                    <div className="text-xs text-slate-400">{customer.id.slice(0, 8)}</div>
                  </div>
                </div>
                <div>
                  <Badge variant={(customer.total_bookings_count || 0) > 10 ? "default" : "secondary"}>
                    {(customer.total_bookings_count || 0) > 10 ? "VIP Member" : "Regular"}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="font-medium">{customer.total_bookings_count || 0}</span>
                  <span className="flex items-center gap-1 text-amber-600">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span className="font-bold">{customer.no_show_count || 0}</span>
                  </span>
                </div>
                <div className="text-right">
                  {(customer.no_show_count || 0) > 2 ? (
                    <Badge className="bg-red-50 text-red-600 border-red-100">High Risk</Badge>
                  ) : (
                    <Badge className="bg-green-50 text-green-600 border-green-100">Trustworthy</Badge>
                  )}
                </div>
              </div>
            )}
          />
        </FetchState>
      </Card>
    </div>
  );
}
