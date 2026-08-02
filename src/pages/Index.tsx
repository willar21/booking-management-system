import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  Scissors,
  Calendar,
  Clock,
  User,
  LogOut,
  LayoutDashboard,
  Users,
  UserCircle,
  Star,
  MapPin,
  Phone,
  ShieldCheck,
  Zap,
  Award,
  Mail,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Gallery } from "@/components/Gallery";
import { Testimonials } from "@/components/Testimonials";
import Navbar from "@/components/Navbar";

// Define shape of each service row from Supabase
interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  duration_minutes: number;
  category: string;
  image_url?: string;
  required_role?: string;
  is_active?: boolean;
  // add other fields if needed
}

// Define shape of site_settings values (all strings in your current usage)
interface SiteSettings {
  business_name: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image: string;
  feature_1_title: string;
  feature_1_desc: string;
  feature_2_title: string;
  feature_2_desc: string;
  feature_3_title: string;
  feature_3_desc: string;
  visit_title: string;
  visit_desc: string;
  visit_image: string;
  footer_desc: string;
  contact_email: string;
  contact_phone: string;
  contact_location: string;
  contact_hours: string;
  // you can add more optional keys later if needed
  [key: string]: string;
}

const Index = () => {
  const { user } = useAuth();

  const [services, setServices] = useState<Service[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({
    business_name: "Wills Barber Shop",
    hero_badge: "Premium Grooming Since 2020",
    hero_title: "Precision cuts for the modern gentleman.",
    hero_subtitle:
      "Experience world-class grooming with our slot-based booking system. From haircuts to spa treatments, we've got you covered in style.",
    hero_image:
      "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=2070",
    feature_1_title: "Expert Barbers",
    feature_1_desc:
      "Our specialists are trained in the latest global trends and classic techniques to ensure you look your best.",
    feature_2_title: "Quick Booking",
    feature_2_desc:
      "No more long queues. Book your slot in seconds through our automated platform and walk right in.",
    feature_3_title: "Premium Products",
    feature_3_desc:
      "We use only the finest grooming products to ensure your skin and hair stay healthy and vibrant.",
    visit_title: "Visit Our Flagship Shop",
    visit_desc:
      "We are conveniently located in the heart of the city, providing a relaxing escape from the urban hustle. Join us for the ultimate grooming experience where tradition meets modern comfort.",
    visit_image:
      "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&q=80&w=2000",
    footer_desc:
      "Professional grooming and wellness services tailored for the modern individual. Experience excellence in every cut and a community like no other.",
    contact_email: "willaraka21@gmail.com",
    contact_phone: "+254 700 000 000",
    contact_location: "Nairobi Athi River",
    contact_hours: "Open Daily: 8am - 8pm",
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      const { data: sData, error: sError } = await supabase
        .from("services")
        .select("*")
        .neq("is_active", false)
        .order("category");

      if (cancelled) return;
      if (sError) {
        console.error("[Index] services:", sError.message);
      } else if (sData) {
        setServices(sData as Service[]);
      }

      const { data: setv, error: setError } = await supabase.from("site_settings").select("*");
      if (cancelled) return;
      if (setError) {
        console.error("[Index] settings:", setError.message);
      } else if (setv) {
        const smap = setv.reduce<Partial<SiteSettings>>((acc, curr) => {
          acc[curr.key as keyof SiteSettings] = curr.value;
          return acc;
        }, {});
        setSettings((prev) => {
          const next: SiteSettings = { ...prev };
          (Object.keys(smap) as (keyof SiteSettings)[]).forEach((key) => {
            const value = smap[key];
            if (typeof value === "string") next[key] = value;
          });
          return next;
        });
      }

      setLoading(false);
    };

    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <Scissors className="animate-bounce text-primary w-12 h-12" />
          <p className="font-bold text-slate-400">Loading {settings.business_name}...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main>
        {/* Hero Section */}
        <div className="relative isolate overflow-hidden bg-slate-900 min-h-[80vh] flex items-center">
          <img
            src={settings.hero_image}
            alt="Hero Background"
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent -z-10" />
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="max-w-2xl lg:mx-0">
              <Badge
                variant="outline"
                className="text-white border-white/20 px-4 py-1 animate-in fade-in slide-in-from-bottom-4 duration-1000"
              >
                {settings.hero_badge}
              </Badge>
              <h1 className="mt-10 text-4xl font-bold tracking-tight text-white sm:text-7xl animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-200">
                {settings.hero_title}
              </h1>
              <p className="mt-6 text-lg leading-8 text-slate-300 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-400 whitespace-pre-wrap">
                {settings.hero_subtitle}
              </p>
              <div className="mt-10 flex items-center gap-x-6 animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-600">
                <Link to="/book">
                  <Button
                    size="lg"
                    className="rounded-full px-8 h-14 text-md shadow-2xl shadow-primary/30 font-bold"
                  >
                    Reserve Your Slot
                  </Button>
                </Link>
                <Link to="/team">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="text-md gap-2 text-white hover:bg-white/10 h-14 px-6 rounded-full border border-white/10"
                  >
                    <Users size={18} /> Our Specialists
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <section className="py-32 bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-16 text-center">
              <div className="group">
                <div className="w-20 h-20 bg-primary/5 rounded-[2rem] flex items-center justify-center mx-auto mb-8 transition-transform group-hover:scale-110 group-hover:rotate-3">
                  <Award className="text-primary w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold mb-4">{settings.feature_1_title}</h3>
                <p className="text-slate-500 leading-relaxed">{settings.feature_1_desc}</p>
              </div>
              <div className="group">
                <div className="w-20 h-20 bg-primary/5 rounded-[2rem] flex items-center justify-center mx-auto mb-8 transition-transform group-hover:scale-110 group-hover:-rotate-3">
                  <Zap className="text-primary w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold mb-4">{settings.feature_2_title}</h3>
                <p className="text-slate-500 leading-relaxed">{settings.feature_2_desc}</p>
              </div>
              <div className="group">
                <div className="w-20 h-20 bg-primary/5 rounded-[2rem] flex items-center justify-center mx-auto mb-8 transition-transform group-hover:scale-110 group-hover:rotate-3">
                  <ShieldCheck className="text-primary w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold mb-4">{settings.feature_3_title}</h3>
                <p className="text-slate-500 leading-relaxed">{settings.feature_3_desc}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Services Showcase */}
        {services.length > 0 && (
          <section id="services" className="py-32 bg-slate-50 relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
              <div className="flex flex-col md:flex-row justify-between items-end mb-20 gap-8">
                <div>
                  <h2 className="text-base font-semibold text-primary uppercase tracking-[0.2em] mb-4">
                    Our Expertise
                  </h2>
                  <p className="text-4xl font-bold text-slate-900 sm:text-5xl tracking-tight">
                    World-Class Menu
                  </p>
                </div>
                <Link to="/book">
                  <Button variant="outline" className="rounded-full px-8 h-12 border-slate-200">
                    View All Services
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {services.slice(0, 6).map((service) => (
                  <Link key={service.id} to={`/book?serviceId=${service.id}`}>
                    <Card
                      className="border-none shadow-sm hover:shadow-2xl transition-all group overflow-hidden bg-white rounded-[2.5rem] cursor-pointer h-full"
                    >
                      <CardHeader className="p-0 h-64 bg-slate-100 relative overflow-hidden">
                        {service.image_url ? (
                          <img
                            src={service.image_url}
                            alt={service.name}
                            className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-primary/5">
                            <Scissors className="text-primary/20" size={64} />
                          </div>
                        )}
                        <div className="absolute top-6 right-6">
                          <Badge className="bg-white/90 backdrop-blur-md text-primary font-bold px-4 py-2 border-none shadow-lg">
                            {service.required_role || "Standard"}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-10">
                        <div className="flex justify-between items-start mb-4">
                          <CardTitle className="text-2xl font-bold">{service.name}</CardTitle>
                          <span className="text-2xl font-black text-primary whitespace-nowrap">
                            Ksh {service.price}
                          </span>
                        </div>
                        <p className="text-slate-500 text-sm mb-8 line-clamp-2 leading-relaxed">
                          {service.description}
                        </p>
                        <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                          <div className="flex items-center gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                            <span className="flex items-center gap-2">
                              <Clock size={16} className="text-primary" /> {service.duration_minutes} MIN
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-yellow-400">
                            <Star size={14} fill="currentColor" />
                            <span className="text-slate-900 font-bold ml-1">5.0</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <Gallery />
        <Testimonials />

        {/* Visit Us Section */}
        <section className="bg-white py-32">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
              <div>
                <h2 className="text-4xl font-bold mb-8 tracking-tight">{settings.visit_title}</h2>
                <p className="text-lg text-slate-500 mb-12 leading-relaxed whitespace-pre-wrap">
                  {settings.visit_desc}
                </p>
                <div className="space-y-8">
                  <div className="flex items-center gap-6 group">
                    <div className="w-16 h-16 bg-primary/5 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                      <MapPin size={28} />
                    </div>
                    <div>
                      <p className="font-bold text-xl mb-1">Location</p>
                      <p className="text-slate-500">{settings.contact_location}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 group">
                    <div className="w-16 h-16 bg-primary/5 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                      <Phone size={28} />
                    </div>
                    <div>
                      <p className="font-bold text-xl mb-1">Direct Line</p>
                      <p className="text-slate-500">{settings.contact_phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 group">
                    <div className="w-16 h-16 bg-primary/5 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                      <Clock size={28} />
                    </div>
                    <div>
                      <p className="font-bold text-xl mb-1">Shop Hours</p>
                      <p className="text-slate-500">{settings.contact_hours}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="h-[600px] bg-slate-100 rounded-[4rem] overflow-hidden shadow-2xl relative border-8 border-white group">
                <img
                  src={settings.visit_image}
                  alt="Shop interior"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-24">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:col-span-2 md:grid-cols-4 gap-16">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-primary p-2 rounded-xl">
                <Scissors className="text-white" size={28} />
              </div>
              <span className="text-3xl font-bold tracking-tight">{settings.business_name}</span>
            </div>
            <p className="text-slate-400 text-lg leading-relaxed max-w-sm mb-10 whitespace-pre-wrap">
              {settings.footer_desc}
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-8 text-xl">Quick Links</h4>
            <ul className="space-y-5 text-slate-400">
              <li>
                <Link to="/team" className="hover:text-white transition-colors text-lg">
                  Our Team
                </Link>
              </li>
              <li>
                <Link to="/book" className="hover:text-white transition-colors text-lg">
                  Book Now
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors text-lg">
                  Member Login
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition-colors text-lg">
                  My Account
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-8 text-xl">Stay Connected</h4>
            <ul className="space-y-5 text-slate-400">
              <li className="flex items-center gap-3 text-lg">
                <Mail size={18} className="text-primary" /> {settings.contact_email}
              </li>
              <li className="flex items-center gap-3 text-lg">
                <Phone size={18} className="text-primary" /> {settings.contact_phone}
              </li>
              <li className="flex items-center gap-3 text-lg">
                <MapPin size={18} className="text-primary" /> {settings.contact_location}
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-24 pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-slate-500 font-medium tracking-wide text-sm uppercase">
            © 2024 {settings.business_name}. Excellence in Grooming.
          </p>
          <div className="flex gap-8 text-slate-500 font-medium text-sm uppercase">
            <span className="text-slate-500">Privacy</span>
            <span className="text-slate-500">Terms</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;