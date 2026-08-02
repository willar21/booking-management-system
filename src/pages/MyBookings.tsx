import React, { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, ChevronLeft, Star } from "lucide-react";
import { format, isAfter, parseISO } from "date-fns";
import { showSuccess, showError } from "@/utils/toast";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { reviewSchema } from "@/lib/schemas";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FetchState } from "@/components/FetchState";
import { logger } from "@/lib/logger";

async function fetchMyBookings(userId: string) {
  const { data, error } = await supabase
    .from("bookings")
    .select(`
      *,
      services:service_id(id, name, price),
      personnel:personnel_id(full_name),
      reviews:reviews(id)
    `)
    .eq("customer_id", userId)
    .order("start_time", { ascending: false });
  if (error) throw error;
  return data || [];
}

export default function MyBookings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [reviewingBooking, setReviewingBooking] = useState<any>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const {
    data: bookings = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["my-bookings", user?.id],
    queryFn: () => fetchMyBookings(user!.id),
    enabled: !!user?.id,
    retry: 2,
  });

  const cancelMutation = useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      if (!user) throw new Error("Not signed in");
      const { error: cancelError } = await supabase
        .from("bookings")
        .update({ status: "CANCELLED" })
        .eq("id", id)
        .eq("customer_id", user.id);
      if (cancelError) throw cancelError;
    },
    onSuccess: async () => {
      showSuccess("Appointment cancelled");
      await queryClient.invalidateQueries({ queryKey: ["my-bookings", user?.id] });
    },
    onError: (err) => {
      logger.error("Cancel booking failed", err);
      showError(err instanceof Error ? err.message : "Cancellation failed");
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!reviewingBooking || !user) throw new Error("Invalid review state");
      const parsed = reviewSchema.safeParse({ rating, comment });
      if (!parsed.success) throw new Error(parsed.error.errors[0]?.message || "Invalid review");
      const { error: insertError } = await supabase.from("reviews").insert({
        booking_id: reviewingBooking.id,
        customer_id: user.id,
        service_id: reviewingBooking.service_id,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      });
      if (insertError) throw insertError;
    },
    onSuccess: async () => {
      showSuccess("Thank you for your feedback!");
      setReviewingBooking(null);
      setComment("");
      await queryClient.invalidateQueries({ queryKey: ["my-bookings", user?.id] });
    },
    onError: (err) => {
      logger.error("Review submit failed", err);
      showError(err instanceof Error ? err.message : "Review failed");
    },
  });

  const handleCancel = (id: string, startTime: string) => {
    const appointmentTime = parseISO(startTime);
    const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
    if (!isAfter(appointmentTime, twoHoursFromNow)) {
      showError("Cannot cancel within 2 hours of the appointment time.");
      return;
    }
    cancelMutation.mutate({ id });
  };

  if (isError) logger.error("Failed to load bookings", error);

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon" aria-label="Go back home">
              <ChevronLeft aria-hidden="true" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">My Appointments</h1>
        </div>

        <FetchState
          loading={isLoading}
          error={isError ? (error instanceof Error ? error.message : "Failed to load appointments") : null}
          onRetry={() => refetch()}
        >
          {bookings.length === 0 ? (
            <Card className="text-center p-12">
              <CardContent>
                <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="text-slate-400" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-semibold mb-2">No appointments yet</h2>
                <p className="text-slate-500 mb-6">You haven't booked any sessions with us.</p>
                <Link to="/book">
                  <Button>Book Your First Session</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <Card key={booking.id} className="overflow-hidden bg-white border-none shadow-sm">
                  <div className="flex flex-col sm:flex-row">
                    <div className="bg-primary text-white p-6 flex flex-col items-center justify-center min-w-[140px]">
                      <span className="text-2xl font-bold">{format(parseISO(booking.start_time), "dd")}</span>
                      <span className="text-sm uppercase opacity-80">
                        {format(parseISO(booking.start_time), "MMM yyyy")}
                      </span>
                    </div>
                    <div className="p-6 flex-1 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-xl font-bold">{booking.services?.name}</h3>
                          <p className="text-slate-500 flex items-center gap-2 mt-1">
                            <User size={14} aria-hidden="true" /> with {booking.personnel?.full_name}
                          </p>
                        </div>
                        <Badge variant={booking.status === "CANCELLED" ? "destructive" : "default"}>
                          {booking.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm font-medium">
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Clock size={16} aria-hidden="true" /> {format(parseISO(booking.start_time), "h:mm a")}
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <span className="text-primary">Ksh</span> {booking.services?.price}
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        {booking.status === "CONFIRMED" && isAfter(parseISO(booking.start_time), new Date()) && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                            disabled={cancelMutation.isPending}
                            onClick={() => handleCancel(booking.id, booking.start_time)}
                          >
                            Cancel Appointment
                          </Button>
                        )}
                        {booking.status === "COMPLETED" && (!booking.reviews || booking.reviews.length === 0) && (
                          <Dialog
                            open={!!reviewingBooking && reviewingBooking.id === booking.id}
                            onOpenChange={(open) => !open && setReviewingBooking(null)}
                          >
                            <DialogTrigger asChild>
                              <Button size="sm" onClick={() => setReviewingBooking(booking)} className="gap-2">
                                <Star size={14} aria-hidden="true" /> Rate & Review
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>How was your session?</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-6 pt-4">
                                <div className="flex justify-center gap-2" role="radiogroup" aria-label="Rating">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <button
                                      key={s}
                                      type="button"
                                      aria-label={`${s} star${s > 1 ? "s" : ""}`}
                                      aria-checked={rating === s}
                                      role="radio"
                                      className={`cursor-pointer transition-colors ${
                                        rating >= s ? "text-yellow-400" : "text-slate-200"
                                      }`}
                                      onClick={() => setRating(s)}
                                    >
                                      <Star
                                        size={32}
                                        className={rating >= s ? "fill-yellow-400" : undefined}
                                        aria-hidden="true"
                                      />
                                    </button>
                                  ))}
                                </div>
                                <Textarea
                                  placeholder="Share your experience with us..."
                                  value={comment}
                                  onChange={(e) => setComment(e.target.value)}
                                  className="min-h-[100px]"
                                  aria-label="Review comment"
                                />
                                <Button
                                  className="w-full"
                                  onClick={() => reviewMutation.mutate()}
                                  disabled={reviewMutation.isPending}
                                >
                                  {reviewMutation.isPending ? "Submitting..." : "Submit Feedback"}
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </FetchState>
      </div>
    </div>
  );
}
