"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Plus, User, Trash2, Clock, Calendar, Edit2, X, Save, AlertCircle } from "lucide-react";
import { showSuccess, showError } from "@/utils/toast";
import ImageUpload from "@/components/ImageUpload";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const ROLES = ['Barber', 'Salonist', 'Beautician', 'Nail Technician', 'Manager', 'Receptionist'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function PersonnelManager() {
  const [personnel, setPersonnel] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  
  const [newStaff, setNewStaff] = useState({ 
    full_name: '', 
    role_type: 'Barber',
    work_start: '08:00',
    work_end: '18:00',
    working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    image_url: ''
  });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase.from("personnel").select("*").order("full_name");
      if (cancelled) return;
      if (error) {
        showError(error.message);
        setPersonnel([]);
      } else {
        setPersonnel(data || []);
      }
      setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchPersonnel = async () => {
    const { data, error } = await supabase.from("personnel").select("*").order("full_name");
    if (error) {
      showError(error.message);
      return;
    }
    setPersonnel(data || []);
    setLoading(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaff.full_name) return;
    
    const { error } = await supabase.from("personnel").insert(newStaff);
    if (error) showError(error.message);
    else {
      showSuccess("New specialist added to the team");
      setNewStaff({ 
        full_name: '', role_type: 'Barber', work_start: '08:00', work_end: '18:00',
        working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        image_url: ''
      });
      fetchPersonnel();
    }
  };

  const handleUpdate = async () => {
    if (!editingStaff) return;
    const { id, ...updateData } = editingStaff;
    
    const finalData = {
      ...updateData,
      image_url: updateData.image_url || null
    };
    
    const { error } = await supabase.from("personnel").update(finalData).eq("id", id);
    if (error) showError(error.message);
    else {
      showSuccess("Specialist profile updated");
      setEditingStaff(null);
      fetchPersonnel();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure? This will remove the specialist and potentially affect their future bookings.")) return;
    const { error } = await supabase.from("personnel").delete().eq("id", id);
    if (error) showError("Cannot delete staff with active bookings");
    else {
      showSuccess("Specialist removed");
      fetchPersonnel();
    }
  };

  const toggleStatus = async (staff: any) => {
    const { error } = await supabase.from("personnel").update({ is_active: !staff.is_active }).eq("id", staff.id);
    if (error) showError(error.message);
    else fetchPersonnel();
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-12 pb-32">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Team Management</h1>
          <p className="text-slate-500">Add new talent or manage your existing specialists.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-1">
          <Card className="border-none shadow-xl ring-1 ring-slate-200">
            <CardHeader className="bg-slate-50">
              <CardTitle className="text-xl">Hire Specialist</CardTitle>
              <CardDescription>Enter details for the new team member.</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleAdd} className="space-y-6">
                <ImageUpload 
                  bucket="personnel"
                  label="Profile Photo"
                  currentImageUrl={newStaff.image_url}
                  onUpload={(url) => setNewStaff({...newStaff, image_url: url})}
                  onRemove={() => setNewStaff({...newStaff, image_url: ""})}
                />
                
                <div className="space-y-4">
                  <div className="space-y-1">
                    <Label className="text-xs uppercase font-black text-slate-400">Full Name</Label>
                    <Input placeholder="John Doe" value={newStaff.full_name} onChange={e => setNewStaff({...newStaff, full_name: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs uppercase font-black text-slate-400">Expertise</Label>
                    <Select value={newStaff.role_type} onValueChange={v => setNewStaff({...newStaff, role_type: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ROLES.map(role => <SelectItem key={role} value={role}>{role}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button type="submit" className="w-full h-12 rounded-xl">
                  <Plus size={18} className="mr-2" /> Register Staff
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="border-none shadow-xl ring-1 ring-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50/50">
                  <TableRow>
                    <TableHead className="pl-6">Specialist</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {personnel.map(staff => (
                    <TableRow key={staff.id} className="group hover:bg-slate-50/50 transition-colors">
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3 py-2">
                          <Avatar className="w-12 h-12 ring-2 ring-white shadow-sm bg-slate-50">
                            <AvatarImage src={staff.image_url} className="object-contain" />
                            <AvatarFallback className="bg-primary/5 text-primary">{staff.full_name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-slate-900">{staff.full_name}</p>
                            <p className="text-[10px] text-slate-400 uppercase tracking-widest">{staff.work_start} - {staff.work_end}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="rounded-full bg-white">{staff.role_type}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className={`rounded-full gap-2 font-bold ${staff.is_active ? 'text-green-600' : 'text-slate-400'}`}
                          onClick={() => toggleStatus(staff)}
                        >
                          <div className={`w-2 h-2 rounded-full ${staff.is_active ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                          {staff.is_active ? 'Active' : 'Offline'}
                        </Button>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Dialog open={editingStaff?.id === staff.id} onOpenChange={(open) => !open && setEditingStaff(null)}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="icon" className="h-9 w-9 rounded-lg" onClick={() => setEditingStaff(staff)} aria-label={`Edit ${staff.full_name}`}>
                                <Edit2 size={14} aria-hidden="true" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl rounded-[2rem]">
                              <DialogHeader>
                                <DialogTitle>Edit Profile: {staff.full_name}</DialogTitle>
                              </DialogHeader>
                              {editingStaff && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6">
                                  <div className="space-y-6">
                                    <ImageUpload 
                                      bucket="personnel"
                                      currentImageUrl={editingStaff.image_url}
                                      onUpload={(url) => setEditingStaff({...editingStaff, image_url: url})}
                                      onRemove={() => setEditingStaff({...editingStaff, image_url: null})}
                                    />
                                    <div className="space-y-2">
                                      <Label className="text-xs uppercase font-black text-slate-400">Full Name</Label>
                                      <Input value={editingStaff.full_name} onChange={e => setEditingStaff({...editingStaff, full_name: e.target.value})} />
                                    </div>
                                    <div className="space-y-2">
                                      <Label className="text-xs uppercase font-black text-slate-400">Primary Role</Label>
                                      <Select value={editingStaff.role_type} onValueChange={v => setEditingStaff({...editingStaff, role_type: v})}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                          {ROLES.map(role => <SelectItem key={role} value={role}>{role}</SelectItem>)}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>
                                  <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="space-y-1">
                                        <Label className="text-xs font-bold text-slate-400">Shift Start</Label>
                                        <Input type="time" value={editingStaff.work_start} onChange={e => setEditingStaff({...editingStaff, work_start: e.target.value})} />
                                      </div>
                                      <div className="space-y-1">
                                        <Label className="text-xs font-bold text-slate-400">Shift End</Label>
                                        <Input type="time" value={editingStaff.work_end} onChange={e => setEditingStaff({...editingStaff, work_end: e.target.value})} />
                                      </div>
                                    </div>
                                    <div className="space-y-2">
                                      <Label className="text-xs font-bold text-slate-400">Active Working Days</Label>
                                      <div className="grid grid-cols-2 gap-2">
                                        {DAYS.map(day => (
                                          <div key={day} className="flex items-center space-x-2">
                                            <Checkbox 
                                              id={`edit-${day}`} 
                                              checked={(editingStaff.working_days || []).includes(day)}
                                              onCheckedChange={(checked) => {
                                                const currentDays = editingStaff.working_days || [];
                                                const days = checked 
                                                  ? [...currentDays, day]
                                                  : currentDays.filter((d: string) => d !== day);
                                                setEditingStaff({...editingStaff, working_days: days});
                                              }}
                                            />
                                            <label htmlFor={`edit-${day}`} className="text-xs">{day}</label>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                    <div className="pt-4 border-t flex gap-3">
                                      <Button variant="ghost" className="flex-1" onClick={() => setEditingStaff(null)}>Cancel</Button>
                                      <Button className="flex-1" onClick={handleUpdate}>Save Changes</Button>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete(staff.id)} aria-label={`Delete ${staff.full_name}`}>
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
      </div>
    </div>
  );
}