import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

function generatePassword(): string {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let pwd = "";
  for (let i = 0; i < 8; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
  return pwd + "A1!";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Não autorizado" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller using getClaims (more reliable in edge functions)
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) return json({ error: "Não autorizado" }, 401);
    const caller = { id: claimsData.claims.sub as string };

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Check role
    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .in("role", ["admin_global", "admin_company"]);
    if (!roles || roles.length === 0) return json({ error: "Acesso negado" }, 403);

    // Get caller's company
    const { data: cu } = await admin
      .from("company_users")
      .select("company_id")
      .eq("user_id", caller.id)
      .limit(1)
      .single();

    const body = await req.json();
    const { action } = body;

    // ── CREATE single participant ──
    if (action === "create") {
      const { name, email, department, password } = body;
      if (!name?.trim() || !email?.trim()) return json({ error: "Nome e e-mail são obrigatórios" }, 400);

      const companyId = cu?.company_id;
      if (!companyId) return json({ error: "Empresa não encontrada" }, 400);

      const finalPassword = password?.trim() || generatePassword();
      const emailLower = email.trim().toLowerCase();

      // Check duplicate participant
      const { data: existing } = await admin
        .from("participants")
        .select("id")
        .eq("company_id", companyId)
        .eq("email", emailLower)
        .limit(1);
      if (existing && existing.length > 0) return json({ error: "Já existe um participante com este e-mail nesta empresa" }, 400);

      // Create or find auth user
      let userId: string;
      const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 });
      const existingUser = users.find((u: any) => u.email === emailLower);

      if (existingUser) {
        userId = existingUser.id;
        // Update password
        await admin.auth.admin.updateUserById(userId, { password: finalPassword });
      } else {
        const { data: newUser, error: userError } = await admin.auth.admin.createUser({
          email: emailLower,
          password: finalPassword,
          email_confirm: true,
        });
        if (userError) return json({ error: `Erro ao criar usuário: ${userError.message}` }, 500);
        userId = newUser.user.id;
      }

      // Insert participant
      const { data: participant, error: pError } = await admin.from("participants").insert({
        company_id: companyId,
        name: name.trim(),
        email: emailLower,
        department: department?.trim() || null,
        user_id: userId,
        initial_password: finalPassword,
      }).select().single();
      if (pError) return json({ error: `Erro ao criar participante: ${pError.message}` }, 500);

      // Insert company_users
      await admin.from("company_users").upsert({
        company_id: companyId,
        user_id: userId,
        name: name.trim(),
        email: emailLower,
        role: "member",
        status: "active",
      }, { onConflict: "user_id,company_id" }).select();

      // Insert user_roles (member)
      await admin.from("user_roles").upsert({
        user_id: userId,
        role: "member",
      }, { onConflict: "user_id,role" }).select();

      return json({ success: true, participant, password: finalPassword });
    }

    // ── IMPORT bulk participants ──
    if (action === "import") {
      const { participants: rows } = body;
      if (!Array.isArray(rows) || rows.length === 0) return json({ error: "Nenhum participante informado" }, 400);

      const companyId = cu?.company_id;
      if (!companyId) return json({ error: "Empresa não encontrada" }, 400);

      // Get existing participants emails
      const { data: existingParticipants } = await admin
        .from("participants")
        .select("email")
        .eq("company_id", companyId);
      const existingEmails = new Set((existingParticipants || []).map((p: any) => p.email));

      // Get all auth users
      const { data: { users: allUsers } } = await admin.auth.admin.listUsers({ perPage: 1000 });
      const usersByEmail = new Map(allUsers.map((u: any) => [u.email, u]));

      const results: Array<{ name: string; email: string; success: boolean; error?: string; password?: string }> = [];

      for (const row of rows) {
        const name = row.name?.trim();
        const email = row.email?.trim()?.toLowerCase();
        const department = row.department?.trim() || null;
        const password = row.password?.trim() || generatePassword();

        if (!name || !email) {
          results.push({ name: name || "", email: email || "", success: false, error: "Nome e e-mail são obrigatórios" });
          continue;
        }

        if (existingEmails.has(email)) {
          results.push({ name, email, success: false, error: "E-mail já cadastrado nesta empresa" });
          continue;
        }

        try {
          let userId: string;
          const existingUser = usersByEmail.get(email);

          if (existingUser) {
            userId = existingUser.id;
            await admin.auth.admin.updateUserById(userId, { password });
          } else {
            const { data: newUser, error: userError } = await admin.auth.admin.createUser({
              email, password, email_confirm: true,
            });
            if (userError) {
              results.push({ name, email, success: false, error: userError.message });
              continue;
            }
            userId = newUser.user.id;
          }

          await admin.from("participants").insert({
            company_id: companyId, name, email, department, user_id: userId, initial_password: password,
          });

          await admin.from("company_users").upsert({
            company_id: companyId, user_id: userId, name, email, role: "member", status: "active",
          }, { onConflict: "user_id,company_id" }).select();

          await admin.from("user_roles").upsert({
            user_id: userId, role: "member",
          }, { onConflict: "user_id,role" }).select();

          existingEmails.add(email);
          results.push({ name, email, success: true, password });
        } catch (e: any) {
          results.push({ name, email, success: false, error: e.message });
        }
      }

      return json({
        success: true,
        total: rows.length,
        imported: results.filter((r) => r.success).length,
        errors: results.filter((r) => !r.success).length,
        results,
      });
    }

    // ── RESET PASSWORD ──
    if (action === "reset-password") {
      const { participantId } = body;
      if (!participantId) return json({ error: "ID do participante obrigatório" }, 400);

      const { data: participant } = await admin
        .from("participants")
        .select("user_id, email, company_id")
        .eq("id", participantId)
        .single();
      if (!participant) return json({ error: "Participante não encontrado" }, 404);

      // Verify same company
      if (cu?.company_id && participant.company_id !== cu.company_id) {
        return json({ error: "Acesso negado" }, 403);
      }

      const newPassword = generatePassword();

      if (participant.user_id) {
        await admin.auth.admin.updateUserById(participant.user_id, { password: newPassword });
      }

      await admin.from("participants").update({ initial_password: newPassword }).eq("id", participantId);

      return json({ success: true, password: newPassword });
    }

    // ── TOGGLE ACTIVE (inactivate / reactivate) ──
    if (action === "toggle-active") {
      const { participantId, active } = body;
      if (!participantId || typeof active !== "boolean") {
        return json({ error: "Parâmetros inválidos" }, 400);
      }

      const { data: participant } = await admin
        .from("participants")
        .select("user_id, company_id")
        .eq("id", participantId)
        .single();
      if (!participant) return json({ error: "Participante não encontrado" }, 404);

      if (cu?.company_id && participant.company_id !== cu.company_id) {
        return json({ error: "Acesso negado" }, 403);
      }

      // Update participant active flag
      const { error: upErr } = await admin
        .from("participants")
        .update({ active })
        .eq("id", participantId);
      if (upErr) return json({ error: `Erro ao atualizar status: ${upErr.message}` }, 500);

      // Mirror status on company_users + ban/unban auth user
      if (participant.user_id) {
        await admin
          .from("company_users")
          .update({ status: active ? "active" : "inactive" })
          .eq("user_id", participant.user_id)
          .eq("company_id", participant.company_id);

        // Ban (effectively block login) when inactive; clear ban when reactivating
        try {
          await admin.auth.admin.updateUserById(participant.user_id, {
            ban_duration: active ? "none" : "876000h", // ~100 years
          } as any);
        } catch (e) {
          console.error("ban toggle failed", e);
        }
      }

      return json({ success: true, active });
    }

    // ── DELETE participant ──
    if (action === "delete") {
      const { participantId } = body;
      if (!participantId) return json({ error: "ID do participante obrigatório" }, 400);

      const { data: participant } = await admin
        .from("participants")
        .select("user_id, company_id")
        .eq("id", participantId)
        .single();
      if (!participant) return json({ error: "Participante não encontrado" }, 404);

      if (cu?.company_id && participant.company_id !== cu.company_id) {
        return json({ error: "Acesso negado" }, 403);
      }

      // Delete predictions, rankings, participant
      await admin.from("predictions").delete().eq("participant_id", participantId);
      await admin.from("rankings_cache").delete().eq("participant_id", participantId);
      await admin.from("participants").delete().eq("id", participantId);

      // Remove company_users and user_roles if no other participant links
      if (participant.user_id) {
        const { data: otherLinks } = await admin
          .from("participants")
          .select("id")
          .eq("user_id", participant.user_id)
          .limit(1);
        if (!otherLinks || otherLinks.length === 0) {
          await admin.from("company_users").delete().eq("user_id", participant.user_id).eq("company_id", participant.company_id);
          // Keep auth user but remove member role
          await admin.from("user_roles").delete().eq("user_id", participant.user_id).eq("role", "member");
        }
      }

      return json({ success: true });
    }

    return json({ error: "Ação inválida" }, 400);
  } catch (err: any) {
    return json({ error: err.message }, 500);
  }
});
