import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Star, Quote, User } from "lucide-react";
import type { Review } from "@/types/domain";

type Testimonial = Pick<Review, "id" | "rating" | "comment" | "created_at"> & {
  full_name?: string | null;
};

export const Testimonials = () => {
  const [reviews, setReviews] = useState<Testimonial[]>([]);

  useEffect(() => {
    let cancelled = false;

    const fetchReviews = async () => {
      // Prefer RPC (security definer) — works without FK embed + respects privacy
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "get_public_testimonials",
        { lim: 3 }
      );

      if (!cancelled && !rpcError && rpcData) {
        setReviews(rpcData as Testimonial[]);
        return;
      }

      // Fallback before migration 003 is applied: reviews only (no profile join)
      const { data, error } = await supabase
        .from("reviews")
        .select("id, rating, comment, created_at")
        .order("created_at", { ascending: false })
        .limit(3);

      if (cancelled) return;
      if (error) {
        console.error("[Testimonials]", error.message);
        return;
      }
      if (data) setReviews(data as Testimonial[]);
    };

    fetchReviews();
    return () => {
      cancelled = true;
    };
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-base font-semibold text-primary uppercase tracking-wide">Customer Love</h2>
          <p className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">What People Are Saying</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {reviews.map((review, idx) => {
            const name = review.full_name || "Valued Client";
            return (
              <div
                key={review.id || idx}
                className="bg-slate-50 p-8 rounded-3xl relative flex flex-col justify-between"
              >
                <div>
                  <Quote className="absolute top-4 right-4 text-primary/10 w-12 h-12" aria-hidden="true" />
                  <div className="flex gap-1 mb-4" aria-label={`${review.rating} out of 5 stars`}>
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} size={16} className="text-yellow-400 fill-yellow-400" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="text-slate-700 italic mb-6 leading-relaxed">"{review.comment}"</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/5 flex items-center justify-center text-primary font-bold">
                    {name !== "Valued Client" ? name[0] : <User size={16} aria-hidden="true" />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{name}</p>
                    <p className="text-xs text-slate-500">Verified Session</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
