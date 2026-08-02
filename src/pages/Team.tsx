import React from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, Clock } from "lucide-react";
import Navbar from "@/components/Navbar";
import { FetchState } from "@/components/FetchState";
import { safeHttpUrl } from "@/lib/safeUrl";
import { useQuery } from "@tanstack/react-query";
import { logger } from "@/lib/logger";

async function fetchActivePersonnel() {
  const { data, error } = await supabase
    .from("personnel")
    .select("*")
    .eq("is_active", true)
    .order("role_type");
  if (error) throw error;
  return data || [];
}

export default function Team() {
  const { data: personnel = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["personnel", "active"],
    queryFn: fetchActivePersonnel,
    retry: 2,
  });

  if (isError) {
    logger.error("Failed to load team", error);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="py-16 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Meet Our Experts</h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Our team of world-class specialists is here to provide you with the best grooming and wellness experience.
          </p>
        </div>

        <FetchState
          loading={isLoading}
          error={isError ? (error instanceof Error ? error.message : "Failed to load team") : null}
          empty={!isLoading && !isError && personnel.length === 0}
          emptyMessage="No team members available right now."
          onRetry={() => refetch()}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {personnel.map((member) => {
              const imageUrl = safeHttpUrl(member.image_url);
              return (
                <Card
                  key={member.id}
                  className="overflow-hidden border-none shadow-lg hover:shadow-xl transition-shadow bg-white rounded-[2rem]"
                >
                  <div className="h-64 bg-slate-50 relative overflow-hidden">
                    {imageUrl ? (
                      <img src={imageUrl} alt={member.full_name} className="w-full h-full object-contain" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-primary/5">
                        <Avatar className="w-24 h-24">
                          <AvatarFallback className="text-2xl">{member.full_name?.[0] || "?"}</AvatarFallback>
                        </Avatar>
                      </div>
                    )}
                    <Badge className="absolute bottom-4 right-4 bg-white/90 text-primary hover:bg-white border-none shadow-sm">
                      {member.role_type}
                    </Badge>
                  </div>
                  <CardContent className="p-6 text-center">
                    <h3 className="text-xl font-bold mb-1">{member.full_name}</h3>
                    <div className="flex items-center justify-center gap-1 text-yellow-500 mb-4" aria-label="Rated 5.0">
                      <Star size={14} fill="currentColor" aria-hidden="true" />
                      <Star size={14} fill="currentColor" aria-hidden="true" />
                      <Star size={14} fill="currentColor" aria-hidden="true" />
                      <Star size={14} fill="currentColor" aria-hidden="true" />
                      <Star size={14} fill="currentColor" aria-hidden="true" />
                      <span className="text-slate-400 text-xs ml-1">(5.0)</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
                      <Clock size={14} aria-hidden="true" />
                      <span>Available {(member.working_days || []).length} days/week</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </FetchState>
      </div>
    </div>
  );
}
