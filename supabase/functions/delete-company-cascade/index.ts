import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller is admin_global — pass JWT explicitly (signing-keys requirement)
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: userData, error: userErr } = await anonClient.auth.getUser(token);
    const caller = userData?.user;
    if (userErr || !caller) {
      console.error("getUser failed:", userErr?.message);
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .eq("role", "admin_global");
    if (!roles || roles.length === 0) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { companyId } = await req.json();
    if (!companyId) {
      return new Response(JSON.stringify({ error: "companyId é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Collect all auth user_ids vinculados à empresa (RH + participantes)
    const userIds = new Set<string>();

    const { data: cu } = await admin
      .from("company_users")
      .select("user_id")
      .eq("company_id", companyId);
    cu?.forEach((r: any) => r.user_id && userIds.add(r.user_id));

    const { data: pa } = await admin
      .from("participants")
      .select("user_id")
      .eq("company_id", companyId);
    pa?.forEach((r: any) => r.user_id && userIds.add(r.user_id));

    // 2. Delete dependent data (order matters because of FKs)
    const tables = [
      "feed_reactions",          // removed via predictions cascade below
      "prediction_points_history",
      "ranking_snapshot_items",  // removed via snapshots
      "ranking_snapshots",
      "rankings_cache",
      "predictions",
      "participants",
      "company_users",
      "audit_logs",
      "company_branding",
      "scoring_rules",
    ];

    // feed_reactions references prediction_id; delete reactions whose predictions belong to this company
    const { data: predIds } = await admin
      .from("predictions")
      .select("id")
      .eq("company_id", companyId);
    if (predIds && predIds.length > 0) {
      const ids = predIds.map((p: any) => p.id);
      await admin.from("feed_reactions").delete().in("prediction_id", ids);
    }

    // ranking_snapshot_items via snapshots
    const { data: snapIds } = await admin
      .from("ranking_snapshots")
      .select("id")
      .eq("company_id", companyId);
    if (snapIds && snapIds.length > 0) {
      const ids = snapIds.map((s: any) => s.id);
      await admin.from("ranking_snapshot_items").delete().in("snapshot_id", ids);
    }

    // Now delete the rest in safe order
    for (const t of [
      "prediction_points_history",
      "ranking_snapshots",
      "rankings_cache",
      "predictions",
      "participants",
      "company_users",
      "audit_logs",
      "company_branding",
      "scoring_rules",
    ]) {
      const { error } = await admin.from(t).delete().eq("company_id", companyId);
      if (error) {
        console.error(`Erro ao limpar ${t}:`, error.message);
      }
    }

    // 3. Delete company itself
    const { error: cErr } = await admin.from("companies").delete().eq("id", companyId);
    if (cErr) {
      return new Response(JSON.stringify({ error: `Erro ao excluir empresa: ${cErr.message}` }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. For each auth user, only delete from auth if they are NOT linked to ANY other company
    let deletedAuthUsers = 0;
    let preservedAuthUsers = 0;
    for (const uid of userIds) {
      const { data: stillCU } = await admin
        .from("company_users")
        .select("id")
        .eq("user_id", uid)
        .limit(1);
      const { data: stillPA } = await admin
        .from("participants")
        .select("id")
        .eq("user_id", uid)
        .limit(1);
      const { data: globalRole } = await admin
        .from("user_roles")
        .select("id")
        .eq("user_id", uid)
        .eq("role", "admin_global")
        .limit(1);

      const stillLinked =
        (stillCU && stillCU.length > 0) ||
        (stillPA && stillPA.length > 0) ||
        (globalRole && globalRole.length > 0);

      if (!stillLinked) {
        // Remove role rows then delete auth user (fully revoke login)
        await admin.from("user_roles").delete().eq("user_id", uid);
        const { error: delErr } = await admin.auth.admin.deleteUser(uid);
        if (delErr) {
          console.error(`Falha ao deletar auth user ${uid}:`, delErr.message);
        } else {
          deletedAuthUsers++;
        }
      } else {
        preservedAuthUsers++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        deletedAuthUsers,
        preservedAuthUsers,
        message: `Empresa excluída. ${deletedAuthUsers} login(s) revogado(s), ${preservedAuthUsers} preservado(s) (vinculado a outra empresa).`,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
