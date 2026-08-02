"use client";

import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  Scissors, 
  UserCircle, 
  LayoutDashboard, 
  Calendar, 
  LogOut, 
  Users, 
  ChevronDown,
  User,
  BarChart,
  ShieldCheck,
  Settings as SettingsIcon,
  Home,
  Search
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import NotificationCenter from "@/components/Notifications";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdmin = profile?.role === 'admin';

  const adminMenu = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/dashboard?view=overview' },
    { id: 'bookings', label: 'Appointments', icon: Calendar, path: '/dashboard?view=bookings' },
    { id: 'team', label: 'Team Experts', icon: Users, path: '/dashboard?view=team' },
    { id: 'services', label: 'Service Catalog', icon: Scissors, path: '/dashboard?view=services' },
    { id: 'customers', label: 'Client Index', icon: Search, path: '/dashboard?view=customers' },
    { id: 'reports', label: 'Analytics', icon: BarChart, path: '/dashboard?view=reports' },
    { id: 'audit', label: 'Audit Trail', icon: ShieldCheck, path: '/dashboard?view=audit' },
    { id: 'settings', label: 'Store Config', icon: SettingsIcon, path: '/dashboard?view=settings' },
  ];

  return (
    <nav className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50 h-20 flex items-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="bg-primary p-2 rounded-xl group-hover:rotate-12 transition-transform duration-300">
              <Scissors className="text-white" size={20} />
            </div>
            <span className="text-xl font-bold tracking-tight">Wills Barber Shop</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            <Link to="/">
              <Button variant="ghost" className={cn("rounded-full font-bold", location.pathname === '/' && "bg-slate-50")}>Home</Button>
            </Link>
            <Link to="/team">
              <Button variant="ghost" className={cn("rounded-full font-bold", location.pathname === '/team' && "bg-slate-50")}>Our Team</Button>
            </Link>
            {user && (
              <Link to="/my-bookings">
                <Button variant="ghost" className={cn("rounded-full font-bold", location.pathname === '/my-bookings' && "bg-slate-50")}>My Appointments</Button>
              </Link>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <NotificationCenter />
          
          {user ? (
            <>
              <Link to="/book" className="hidden sm:block">
                <Button className="rounded-full px-6 font-bold shadow-lg shadow-primary/20">Book Now</Button>
              </Link>
              {isAdmin && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="rounded-full gap-2 border-primary/20 bg-primary/5 hover:bg-primary/10 transition-all font-bold">
                      <LayoutDashboard size={18} className="text-primary" />
                      <span className="hidden sm:inline">Command Center</span>
                      <ChevronDown size={14} className="opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-64 p-2 rounded-2xl border-none shadow-2xl" align="end">
                    <DropdownMenuLabel className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] px-4 py-3">Operations Portal</DropdownMenuLabel>
                    {adminMenu.map((item) => (
                      <DropdownMenuItem 
                        key={item.id} 
                        className="rounded-xl px-4 py-3 cursor-pointer gap-3 focus:bg-primary focus:text-white group"
                        onClick={() => navigate(item.path)}
                      >
                        <item.icon size={18} className="text-slate-500 group-focus:text-white" />
                        <span className="font-bold">{item.label}</span>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator className="my-2 bg-slate-50" />
                    <DropdownMenuItem 
                      className="rounded-xl px-4 py-3 text-red-500 focus:bg-red-50 focus:text-red-600 font-bold"
                      onClick={() => signOut()}
                    >
                      <LogOut size={18} className="mr-3" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <Link to="/profile">
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100" aria-label="Open profile">
                  <UserCircle size={24} aria-hidden="true" />
                </Button>
              </Link>
              
              {!isAdmin && (
                <Button variant="ghost" size="icon" onClick={() => signOut()} className="rounded-full text-slate-400 hover:text-red-500" aria-label="Sign out">
                  <LogOut size={20} aria-hidden="true" />
                </Button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" className="font-bold">Sign In</Button>
              </Link>
              <Link to="/book">
                <Button className="rounded-full px-6 font-bold shadow-lg shadow-primary/20">Book Now</Button>
              </Link>
            </div>
          )}
          

        </div>
      </div>
    </nav>
  );
}