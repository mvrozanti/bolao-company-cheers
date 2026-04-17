import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email, password, secret } = await req.json();

    // Simple shared secret guard so this endpoint can't be abused
    const expected = Deno.env.get("BOOTSTRAP_SECRET") ?? "palpitador-bootstrap-2026";
    if (secret !== expected) {
      return new Response(JSON.stringify({ error: "forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!email || !password) {
      return new Response(JSON.stringify({ error: "email and password required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Check existing
    const { data: list } = await admin.auth.admin.listUsers();
    let user = list.users.find((u: any) => u.email === email.toLowerCase());

    if (!user) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: email.toLowerCase(),
        password,
        email_confirm: true,
      });
      if (createErr) {
        return new Response(JSON.stringify({ error: createErr.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      user = created.user;
    } else {
      // Update password to ensure it matches
      await admin.auth.admin.updateUserById(user.id, { password });
    }

    // Ensure admin_global role
    const { data: existingRole } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", user!.id)
      .eq("role", "admin_global")
      .maybeSingle();

    if (!existingRole) {
      const { error: roleErr } = await admin.from("user_roles").insert({
        user_id: user!.id,
        role: "admin_global",
      });
      if (roleErr) {
        return new Response(JSON.stringify({ error: `role: ${roleErr.message}` }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(
      JSON.stringify({ success: true, user_id: user!.id, email: user!.email }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
