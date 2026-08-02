"use client";

import React from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ChevronLeft } from "lucide-react";
import { showSuccess, showError } from "@/utils/toast";
import ImageUpload from "@/components/ImageUpload";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createServiceSchema, type CreateServiceInput } from "@/lib/schemas";

const ROLES = ["Barber", "Salonist", "Beautician", "Nail Technician", "Manager", "Receptionist"];
const CATEGORIES = ["Haircut", "Shave", "Spa", "Nails", "Massage", "Other"];

export default function CreateService() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateServiceInput>({
    resolver: zodResolver(createServiceSchema),
    defaultValues: {
      name: "",
      description: "",
      duration_minutes: 30,
      price: 0,
      required_role: "Barber",
      category: "Haircut",
      image_url: "",
      is_active: true,
    },
  });

  const imageUrl = watch("image_url");
  const category = watch("category");
  const requiredRole = watch("required_role");

  const onSubmit = async (values: CreateServiceInput) => {
    const { error } = await supabase.from("services").insert({
      ...values,
      image_url: values.image_url || null,
    });
    if (error) showError(error.message);
    else {
      showSuccess("New service is now live on the menu");
      navigate("/admin/manage-services");
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8 pb-32">
      <div className="flex items-center gap-4">
        <Link to="/dashboard">
          <Button variant="ghost" size="icon" className="rounded-full" aria-label="Back to dashboard">
            <ChevronLeft aria-hidden="true" />
          </Button>
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Create New Service</h1>
      </div>

      <Card className="border-none shadow-xl ring-1 ring-slate-200">
        <CardHeader className="bg-slate-50">
          <CardTitle className="text-xl flex items-center gap-2">
            <Plus size={18} aria-hidden="true" /> Service Configuration
          </CardTitle>
          <CardDescription>Define the details, pricing, and requirements for this service.</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
            <ImageUpload
              bucket="services"
              label="Display Photo"
              currentImageUrl={imageUrl}
              onUpload={(url) => setValue("image_url", url, { shouldValidate: true })}
              onRemove={() => setValue("image_url", "", { shouldValidate: true })}
            />

            <div className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="service-name" className="text-[10px] uppercase font-black text-slate-400">
                  Service Name
                </Label>
                <Input id="service-name" placeholder="e.g. Sharp Taper" {...register("name")} />
                {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-black text-slate-400">Category</Label>
                  <Select value={category} onValueChange={(v) => setValue("category", v, { shouldValidate: true })}>
                    <SelectTrigger aria-label="Category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="service-price" className="text-[10px] uppercase font-black text-slate-400">
                    Price (Ksh)
                  </Label>
                  <Input id="service-price" type="number" {...register("price")} />
                  {errors.price && <p className="text-xs text-red-500">{errors.price.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="service-duration" className="text-[10px] uppercase font-black text-slate-400">
                    Duration (Min)
                  </Label>
                  <Input id="service-duration" type="number" {...register("duration_minutes")} />
                  {errors.duration_minutes && (
                    <p className="text-xs text-red-500">{errors.duration_minutes.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-black text-slate-400">Specialist Role</Label>
                  <Select
                    value={requiredRole}
                    onValueChange={(v) => setValue("required_role", v, { shouldValidate: true })}
                  >
                    <SelectTrigger aria-label="Specialist role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="service-desc" className="text-[10px] uppercase font-black text-slate-400">
                  Description
                </Label>
                <Textarea
                  id="service-desc"
                  placeholder="Details about the service..."
                  className="resize-none h-24"
                  {...register("description")}
                />
              </div>
            </div>

            <Button type="submit" className="w-full h-12 rounded-xl font-bold" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Add to Menu"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
