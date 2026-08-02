"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { showSuccess, showError } from "@/utils/toast";
import { Save, Image as ImageIcon, Phone, Mail, MapPin, Clock, Plus, Trash2, Globe, Layout, Sparkles, MessageSquare, Info } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isSafeHttpUrl } from "@/lib/safeUrl";

/**
 * Global Settings Manager
 * 
 * Allows administrators to customize the shop's brand identity, contact 
 * details, and homepage content without touching the code.
 */

export default function Settings() {
  const [settings, setSettings] = useState<any>({});
  const [gallery, setGallery] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newGalleryItem, setNewGalleryItem] = useState({ url: "", title: "" });

  useEffect(() => {
    let cancelled = false;
    const fetchSettings = async () => {
      setLoading(true);
      const { data, error } = await supabase.from("site_settings").select("*");
      if (cancelled) return;
      if (error) {
        showError(error.message);
        setLoading(false);
        return;
      }
      if (data) {
        const settingsMap = data.reduce((acc: Record<string, string>, curr) => {
          acc[curr.key] = curr.value;
          return acc;
        }, {});
        setSettings(settingsMap);

        try {
          const parsedGallery = JSON.parse(settingsMap.gallery_images || "[]");
          setGallery(Array.isArray(parsedGallery) ? parsedGallery : []);
        } catch {
          showError("Gallery settings were invalid and were reset.");
          setGallery([]);
        }
      }
      setLoading(false);
    };
    fetchSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Loads all key-value pairs from the site_settings table.
   */
  const fetchSettings = async () => {
    const { data, error } = await supabase.from("site_settings").select("*");
    if (error) {
      showError(error.message);
      return;
    }
    if (data) {
      const settingsMap = data.reduce((acc: Record<string, string>, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {});
      setSettings(settingsMap);

      try {
        const parsedGallery = JSON.parse(settingsMap.gallery_images || "[]");
        setGallery(Array.isArray(parsedGallery) ? parsedGallery : []);
      } catch {
        setGallery([]);
      }
    }
    setLoading(false);
  };

  /**
   * Upserts a setting value into the database.
   */
  const handleUpdate = async (key: string, value: string) => {
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    
    if (error) showError("Update failed");
    else {
      showSuccess(`${key.replace(/_/g, ' ')} saved`);
      fetchSettings();
    }
  };

  const saveGallery = async (updatedGallery: any[]) => {
    const { error } = await supabase
      .from("site_settings")
      .upsert({ 
        key: 'gallery_images', 
        value: JSON.stringify(updatedGallery), 
        updated_at: new Date().toISOString() 
      }, { onConflict: 'key' });

    if (error) showError("Gallery update failed");
    else {
      setGallery(updatedGallery);
      showSuccess("Gallery updated");
    }
  };

  const addToGallery = () => {
    if (!newGalleryItem.url) return;
    if (!isSafeHttpUrl(newGalleryItem.url)) {
      showError("Gallery image URL must start with http:// or https://");
      return;
    }
    const updated = [...gallery, newGalleryItem];
    saveGallery(updated);
    setNewGalleryItem({ url: "", title: "" });
  };

  const removeFromGallery = (index: number) => {
    const updated = gallery.filter((_, i) => i !== index);
    saveGallery(updated);
  };

  /**
   * Generic field component for configuration keys.
   */
  const SettingField = ({ label, id, type = "input", icon: Icon }: any) => (
    <div className="space-y-2">
      <Label className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider">
        {Icon && <Icon size={14}/>} {label}
      </Label>
      <div className="flex gap-2">
        {type === "textarea" ? (
          <Textarea 
            value={settings[id] || ""} 
            onChange={(e) => setSettings({...settings, [id]: e.target.value})} 
            className="min-h-[100px]"
          />
        ) : (
          <Input 
            value={settings[id] || ""} 
            onChange={(e) => setSettings({...settings, [id]: e.target.value})} 
          />
        )}
        <Button 
          variant="outline" 
          size="icon" 
          className="h-10 w-10 shrink-0"
          aria-label={`Save ${label}`}
          onClick={() => handleUpdate(id, settings[id])}
        >
          <Save size={16} aria-hidden="true"/>
        </Button>
      </div>
    </div>
  );

  if (loading) return <div className="p-8 flex items-center justify-center min-h-screen">Loading configuration...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-12 pb-24">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Business Configuration</h1>
          <p className="text-slate-500">Manage your brand identity, content, and imagery.</p>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-8">
        <TabsList className="bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="general" className="rounded-lg px-6">Core Identity</TabsTrigger>
          <TabsTrigger value="hero" className="rounded-lg px-6">Hero & Brand Content</TabsTrigger>
          <TabsTrigger value="features" className="rounded-lg px-6">Features</TabsTrigger>
          <TabsTrigger value="gallery" className="rounded-lg px-6">Gallery</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-8 animate-in fade-in duration-300">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Main Contacts</CardTitle>
              <CardDescription>Primary communication channels for the shop.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SettingField label="Business Name" id="business_name" />
              <SettingField label="Email Address" id="contact_email" icon={Mail} />
              <SettingField label="Physical Location" id="contact_location" icon={MapPin} />
              <SettingField label="Phone Number" id="contact_phone" icon={Phone} />
              <SettingField label="Shop Hours" id="contact_hours" icon={Clock} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hero" className="space-y-12 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="lg:col-span-2 border-none shadow-sm">
              <CardHeader>
                <CardTitle>Homepage Hero</CardTitle>
                <CardDescription>Main headline and subtext for the top of the site.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <SettingField label="Hero Badge" id="hero_badge" />
                <SettingField label="Hero Title" id="hero_title" />
                <SettingField label="Hero Subtitle" id="hero_subtitle" type="textarea" />
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle>Hero Background</CardTitle>
              </CardHeader>
              <CardContent>
                <ImageUpload 
                  bucket="branding"
                  currentImageUrl={settings.hero_image}
                  onUpload={(url) => handleUpdate('hero_image', url)}
                  onRemove={() => handleUpdate('hero_image', "")}
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="lg:col-span-2 border-none shadow-sm">
              <CardHeader>
                <CardTitle>Visit Us Section</CardTitle>
                <CardDescription>Details about the physical shop location and story.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <SettingField label="Visit Title" id="visit_title" />
                <SettingField label="Visit Description" id="visit_desc" type="textarea" />
                <SettingField label="Footer Summary" id="footer_desc" type="textarea" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t">
                  <SettingField label="Location Detail" id="contact_location" icon={MapPin} />
                  <SettingField label="Contact Line" id="contact_phone" icon={Phone} />
                  <SettingField label="Operating Hours" id="contact_hours" icon={Clock} />
                  <SettingField label="Public Name" id="business_name" icon={Info} />
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle>Shop Interior Photo</CardTitle>
              </CardHeader>
              <CardContent>
                <ImageUpload 
                  bucket="branding"
                  currentImageUrl={settings.visit_image}
                  onUpload={(url) => handleUpdate('visit_image', url)}
                  onRemove={() => handleUpdate('visit_image', "")}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="features" className="space-y-8 animate-in fade-in duration-300">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>The "Big Three" Features</CardTitle>
              <CardDescription>Key highlights displayed on the homepage.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-4 p-4 bg-slate-50 rounded-2xl">
                <Label className="font-black text-primary">Feature 1</Label>
                <SettingField label="Title" id="feature_1_title" />
                <SettingField label="Desc" id="feature_1_desc" type="textarea" />
              </div>
              <div className="space-y-4 p-4 bg-slate-50 rounded-2xl">
                <Label className="font-black text-primary">Feature 2</Label>
                <SettingField label="Title" id="feature_2_title" />
                <SettingField label="Desc" id="feature_2_desc" type="textarea" />
              </div>
              <div className="space-y-4 p-4 bg-slate-50 rounded-2xl">
                <Label className="font-black text-primary">Feature 3</Label>
                <SettingField label="Title" id="feature_3_title" />
                <SettingField label="Desc" id="feature_3_desc" type="textarea" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gallery" className="space-y-8 animate-in fade-in duration-300">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Homepage Showcase</CardTitle>
              <CardDescription>Add or remove images from the main gallery.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-200 space-y-4">
                <ImageUpload 
                  bucket="gallery"
                  label="Select Image"
                  currentImageUrl={newGalleryItem.url}
                  onUpload={(url) => setNewGalleryItem({...newGalleryItem, url})}
                  onRemove={() => setNewGalleryItem({...newGalleryItem, url: ""})}
                />
                <div className="space-y-2">
                  <Label>Image Label</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="e.g. Sharp Fade" 
                      value={newGalleryItem.title} 
                      onChange={e => setNewGalleryItem({...newGalleryItem, title: e.target.value})} 
                    />
                    <Button onClick={addToGallery} disabled={!newGalleryItem.url}>Add to Gallery</Button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {gallery.map((item, idx) => (
                  <div key={idx} className="group relative aspect-square rounded-xl overflow-hidden bg-slate-100 border">
                    <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 text-center">
                      <p className="text-white text-xs font-bold mb-2 truncate w-full">{item.title || 'No Label'}</p>
                      <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => removeFromGallery(idx)} aria-label={`Remove ${item.title || 'gallery image'}`}>
                        <Trash2 size={14} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}