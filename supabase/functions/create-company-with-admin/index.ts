import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify caller is admin_global
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller with anon client
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller } } = await anonClient.auth.getUser();
    if (!caller) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin_global role
    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", caller.id).eq("role", "admin_global");
    if (!roles || roles.length === 0) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { companyName, companySlug, companyStatus, adminName, adminEmail } = body;

    if (!companyName?.trim() || !companySlug?.trim() || !adminName?.trim() || !adminEmail?.trim()) {
      return new Response(JSON.stringify({ error: "Todos os campos obrigatórios devem ser preenchidos" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check slug uniqueness
    const { data: existingSlug } = await admin.from("companies").select("id").eq("slug", companySlug.trim().toLowerCase()).limit(1);
    if (existingSlug && existingSlug.length > 0) {
      return new Response(JSON.stringify({ error: "Slug já está em uso" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Create company
    const { data: company, error: companyError } = await admin.from("companies").insert({
      name: companyName.trim(),
      slug: companySlug.trim().toLowerCase(),
      status: companyStatus || "active",
    }).select().single();

    if (companyError) {
      return new Response(JSON.stringify({ error: `Erro ao criar empresa: ${companyError.message}` }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Check if user exists in auth
    const { data: { users } } = await admin.auth.admin.listUsers();
    const existingUser = users.find((u: any) => u.email === adminEmail.trim().toLowerCase());

    let userId: string;
    let userCreated = false;
    const tempPassword = crypto.randomUUID().slice(0, 12) + "A1!";

    if (existingUser) {
      userId = existingUser.id;
    } else {
      // Create auth user
      const { data: newUser, error: userError } = await admin.auth.admin.createUser({
        email: adminEmail.trim().toLowerCase(),
        password: tempPassword,
        email_confirm: true,
      });
      if (userError) {
        // Rollback company
        await admin.from("companies").delete().eq("id", company.id);
        return new Response(JSON.stringify({ error: `Erro ao criar usuário: ${userError.message}` }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      userId = newUser.user.id;
      userCreated = true;
    }

    // 3. Create company_users record
    const { error: cuError } = await admin.from("company_users").insert({
      company_id: company.id,
      user_id: userId,
      name: adminName.trim(),
      email: adminEmail.trim().toLowerCase(),
      role: "admin_company",
      status: "active",
      initial_password: userCreated ? tempPassword : null,
    });

    if (cuError) {
      // Rollback
      if (userCreated) await admin.auth.admin.deleteUser(userId);
      await admin.from("companies").delete().eq("id", company.id);
      return new Response(JSON.stringify({ error: `Erro ao vincular admin: ${cuError.message}` }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Create user_roles record
    const { error: roleError } = await admin.from("user_roles").insert({
      user_id: userId,
      role: "admin_company",
    });

    if (roleError) {
      console.error("Role insert error (non-fatal):", roleError.message);
    }

    return new Response(JSON.stringify({
      success: true,
      company,
      userCreated,
      tempPassword: userCreated ? tempPassword : null,
      message: userCreated
        ? `Empresa criada com sucesso. Admin vinculado. Senha temporária gerada.`
        : `Empresa criada com sucesso. Admin vinculado (usuário já existente).`,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
