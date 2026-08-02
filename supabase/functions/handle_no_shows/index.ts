import { serve } from "https://deno.land/std@0.190.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? 'https://booking-management-system-sigma.vercel.app',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log("[handle_no_shows] Starting automated no-show cleanup...");

    // Find CONFIRMED bookings where end_time passed 15 minutes ago
    const gracePeriodEnd = new Date(Date.now() - 15 * 60 * 1000).toISOString();

    const { data, error } = await supabaseClient
      .from('bookings')
      .update({ status: 'NO_SHOW' })
      .eq('status', 'CONFIRMED')
      .lt('end_time', gracePeriodEnd)
      .select();

    if (error) throw error;

    console.log(`[handle_no_shows] Successfully marked ${data?.length || 0} bookings as NO_SHOW.`);

    return new Response(JSON.stringify({ 
      success: true, 
      count: data?.length || 0 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error("[handle_no_shows] Error during no-show cleanup:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})