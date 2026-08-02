"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Trash2, Edit2, Eye, EyeOff, Scissors, ChevronLeft, Plus } from "lucide-react";
import { showSuccess, showError } from "@/utils/toast";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ImageUpload from "@/components/ImageUpload";

const ROLES = ['Barber', 'Salonist', 'Beautician', 'Nail Technician', 'Manager', 'Receptionist'];
const CATEGORIES = ['Haircut', 'Shave', 'Spa', 'Nails', 'Massage', 'Other'];

export default function ManageServices() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingService, setEditingService] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchServices = async () => {
      setLoading(true);
      const { data, error } = await supabase.from("services").select("*").order("category").order("name");
      if (cancelled) return;
      if (error) {
        showError(error.message);
        setServices([]);
      } else {
        setServices(data || []);
      }
      setLoading(false);
    };
    fetchServices();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchServices = async () => {
    const { data, error } = await supabase.from("services").select("*").order("category").order("name");
    if (error) {
      showError(error.message);
      return;
    }
    setServices(data || []);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure? This will remove the service permanently.")) return;
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) showError("Cannot delete service with active bookings");
    else {
      showSuccess("Service removed from catalog");
      fetchServices();
    }
  };

  const toggleStatus = async (id: string, current: boolean) => {
    const { error } = await supabase.from("services").update({ is_active: !current }).eq("id", id);
    if (error) showError(error.message);
    else {
      showSuccess(`Service ${!current ? 'is now visible' : 'is now hidden'} to customers`);
      fetchServices();
    }
  };

  const handleUpdate = async () => {
    if (!editingService) return;
    const { id, ...updateData } = editingService;
    
    // Ensure empty image_url is stored as NULL for cleaner database records
    const finalData = {
      ...updateData,
      image_url: updateData.image_url || null
    };

    const { error } = await supabase.from("services").update(finalData).eq("id", id);
    if (error) showError(error.message);
    else {
      showSuccess("Service updated");
      setEditingService(null);
      fetchServices();
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 pb-32">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon" className="rounded-full" aria-label="Back to dashboard"><ChevronLeft aria-hidden="true" /></Button>
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">Service Management</h1>
        </div>
        <Link to="/admin/create-service">
          <Button className="rounded-full px-6 gap-2"><Plus size={16}/> New Service</Button>
        </Link>
      </div>

      <Card className="border-none shadow-xl ring-1 ring-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow>
                <TableHead className="pl-6">Visibility</TableHead>
                <TableHead>Service Info</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.map(service => (
                <TableRow key={service.id} className={`group hover:bg-slate-50/50 transition-colors ${!service.is_active ? 'opacity-60' : ''}`}>
                  <TableCell className="pl-6">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="rounded-full gap-2 font-bold p-0 px-2"
                      onClick={() => toggleStatus(service.id, service.is_active)}
                    >
                      {service.is_active ? 
                        <><Eye size={14} className="text-green-500" /> <span className="text-xs text-green-600">Live</span></> : 
                        <><EyeOff size={14} className="text-slate-400" /> <span className="text-xs text-slate-500">Hidden</span></>
                      }
                    </Button>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3 py-2">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden border flex-shrink-0">
                        {service.image_url ? (
                          <img src={service.image_url} className="w-full h-full object-contain" alt="" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <Scissors size={18} />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{service.name}</p>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest">{service.duration_minutes} min • {service.required_role}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-white rounded-full px-3">{service.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="font-black text-primary whitespace-nowrap">Ksh {service.price}</span>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex justify-end gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                      <Dialog open={editingService?.id === service.id} onOpenChange={(open) => !open && setEditingService(null)}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="icon" className="h-9 w-9 rounded-lg" onClick={() => setEditingService(service)} aria-label={`Edit ${service.name}`}>
                            <Edit2 size={14} aria-hidden="true" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl rounded-[2rem]">
                          <DialogHeader><DialogTitle>Edit Service: {service.name}</DialogTitle></DialogHeader>
                          {editingService && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6">
                              <div className="space-y-6">
                                <ImageUpload 
                                  bucket="services"
                                  currentImageUrl={editingService.image_url}
                                  onUpload={(url) => setEditingService({...editingService, image_url: url})}
                                  onRemove={() => setEditingService({...editingService, image_url: null})}
                                />
                                <div className="space-y-2">
                                  <Label className="text-xs font-bold text-slate-400">Service Name</Label>
                                  <Input value={editingService.name} onChange={e => setEditingService({...editingService, name: e.target.value})} />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-xs font-bold text-slate-400">Price (Ksh)</Label>
                                  <Input type="number" value={editingService.price} onChange={e => setEditingService({...editingService, price: parseFloat(e.target.value) || 0})} />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-xs font-bold text-slate-400">Duration (Min)</Label>
                                  <Input type="number" value={editingService.duration_minutes} onChange={e => setEditingService({...editingService, duration_minutes: parseInt(e.target.value) || 0})} />
                                </div>
                              </div>
                              <div className="space-y-6">
                                <div className="space-y-2">
                                  <Label className="text-xs font-bold text-slate-400">Category</Label>
                                  <Select value={editingService.category} onValueChange={v => setEditingService({...editingService, category: v})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                      {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-xs font-bold text-slate-400">Specialist Role</Label>
                                  <Select value={editingService.required_role} onValueChange={v => setEditingService({...editingService, required_role: v})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                      {ROLES.map(role => <SelectItem key={role} value={role}>{role}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-xs font-bold text-slate-400">Description</Label>
                                  <Textarea value={editingService.description || ""} onChange={e => setEditingService({...editingService, description: e.target.value})} className="h-24 resize-none" />
                                </div>
                                <div className="flex gap-3 pt-4 border-t">
                                  <Button variant="ghost" className="flex-1" onClick={() => setEditingService(null)}>Cancel</Button>
                                  <Button className="flex-1" onClick={handleUpdate}>Save Changes</Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                      <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-red-500 hover:bg-red-50" onClick={() => handleDelete(service.id)} aria-label={`Delete ${service.name}`}>
                        <Trash2 size={14} aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}