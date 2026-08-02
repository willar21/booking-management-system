"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, ImageIcon, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { showError } from "@/utils/toast";

interface ImageUploadProps {
  bucket: string;
  onUpload: (url: string) => void;
  onRemove?: () => void;
  currentImageUrl?: string;
  label?: string;
  className?: string;
}

export default function ImageUpload({ 
  bucket, 
  onUpload, 
  onRemove, 
  currentImageUrl, 
  label,
  className 
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      onUpload(publicUrl);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to upload image. Please check bucket permissions.";
      showError(message);
    } finally {
      setUploading(false);
      // Clear the input value so the same file can be selected again if needed
      if (event.target) event.target.value = '';
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <Label className="text-sm text-slate-500 font-medium">{label}</Label>}
      
      <div className="relative group">
        {currentImageUrl ? (
          <div className="relative aspect-video rounded-2xl overflow-hidden border bg-slate-50">
            <img 
              src={currentImageUrl} 
              alt="Preview" 
              className="w-full h-full object-contain"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <Button 
                variant="destructive" 
                size="icon" 
                className="h-8 w-8 rounded-full"
                aria-label="Remove image"
                onClick={(e) => {
                  e.preventDefault();
                  onRemove?.();
                }}
              >
                <X size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <label className={`
            flex flex-col items-center justify-center w-full aspect-video 
            border-2 border-dashed border-slate-200 rounded-2xl 
            cursor-pointer hover:bg-slate-50 hover:border-primary/50 
            transition-all duration-200
            ${uploading ? 'pointer-events-none opacity-50' : ''}
          `}>
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              {uploading ? (
                <div className="flex flex-col items-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
                  <p className="text-xs text-slate-400">Uploading...</p>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-slate-400 mb-2" />
                  <p className="text-sm text-slate-500">
                    <span className="font-bold">Click to upload</span>
                  </p>
                  <p className="text-xs text-slate-400">PNG, JPG or WebP</p>
                </>
              )}
            </div>
            <Input 
              type="file" 
              className="hidden" 
              accept="image/*"
              onChange={handleFileChange}
              disabled={uploading}
            />
          </label>
        )}
      </div>
    </div>
  );
}