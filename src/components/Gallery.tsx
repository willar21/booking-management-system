import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Maximize2 } from "lucide-react";
import { isSafeHttpUrl } from "@/lib/safeUrl";

export const Gallery = () => {
  const [images, setImages] = useState<{ url: string; title?: string }[]>([]);

  useEffect(() => {
    let cancelled = false;
    const fetchGallery = async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "gallery_images")
        .single();
      if (cancelled) return;
      if (error || !data) return;
      try {
        const parsed = JSON.parse(data.value);
        if (Array.isArray(parsed)) {
          setImages(
            parsed.filter((img: { url?: string }) => isSafeHttpUrl(img?.url))
          );
        }
      } catch {
        console.error("[Gallery] Failed to parse gallery images");
      }
    };
    fetchGallery();
    return () => { cancelled = true; };
  }, []);

  if (images.length === 0) return null;

  return (
    <section className="py-32 bg-slate-50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-20">
          <h2 className="text-base font-semibold text-primary uppercase tracking-[0.3em] mb-4">Our Work</h2>
          <p className="text-4xl font-bold text-slate-900 sm:text-5xl tracking-tight">The Wills Showcase</p>
        </div>
        
        <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
          {images.map((img, idx) => (
            <div key={idx} className="relative overflow-hidden rounded-[2rem] group border-4 border-white shadow-xl bg-white">
              <img 
                src={img.url} 
                alt={img.title || "Gallery image"}
                className="w-full h-auto object-contain transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <Maximize2 className="text-white" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
