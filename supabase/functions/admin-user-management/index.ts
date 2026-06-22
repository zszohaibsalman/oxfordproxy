import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function verifyAdmin(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) throw new Error("Unauthorized");

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
  if (claimsError || !claimsData?.claims?.sub) throw new Error("Unauthorized");

  const callerId = claimsData.claims.sub as string;

  const adminClient = createClient(supabaseUrl, serviceKey);
  const { data: roles } = await adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", callerId)
    .eq("role", "admin");
  const email = (claimsData.claims.email as string | undefined)?.trim().toLowerCase();
  const isAdminEmail = email === "oxfordskillscenterltd@gmail.com";
  if ((!roles || roles.length === 0) && isAdminEmail) {
    await adminClient.from("user_roles").insert({ user_id: callerId, role: "admin" });
  } else if (!roles || roles.length === 0) {
    throw new Error("Forbidden: admin only");
  }

  return { adminClient, callerId };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { adminClient, callerId } = await verifyAdmin(req);
    const body = await req.json();
    const { action, userId, userIds } = body;

    // Action: approve-profile-update — apply approved student profile changes using trusted admin access
    if (action === "approve-profile-update") {
      const { requestId, notes } = body;
      if (!requestId) {
        return new Response(JSON.stringify({ error: "requestId required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: req, error: reqErr } = await adminClient
        .from("profile_update_requests")
        .select("id,user_id,requested_changes,status")
        .eq("id", requestId)
        .single();
      if (reqErr || !req) {
        return new Response(JSON.stringify({ error: "Update request not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const allowedFields = new Set([
        "email", "first_name", "last_name", "phone", "passport_number", "date_of_birth",
        "nationality", "father_name", "mother_name", "gender", "marital_status", "children",
        "last_qualification", "postal_code", "country", "blood_group", "religion", "address",
        "profile_picture_url",
      ]);
      const updateData: Record<string, unknown> = {};
      const changes = (req.requested_changes || {}) as Record<string, { new?: unknown } | unknown>;
      Object.entries(changes).forEach(([field, value]) => {
        if (!allowedFields.has(field)) return;
        const nextValue = value && typeof value === "object" && "new" in value ? (value as { new?: unknown }).new : value;
        updateData[field] = field === "date_of_birth" && (nextValue === "" || nextValue == null) ? null : nextValue;
      });
      updateData.updated_at = new Date().toISOString();

      const { data: authUser } = await adminClient.auth.admin.getUserById(req.user_id);
      const email = String(updateData.email || authUser?.user?.email || "");
      const { data: existing } = await adminClient
        .from("profiles")
        .select("id")
        .eq("user_id", req.user_id)
        .limit(1)
        .maybeSingle();

      const profileWrite = existing?.id
        ? await adminClient.from("profiles").update(updateData).eq("id", existing.id).select("id").single()
        : await adminClient.from("profiles").insert({ user_id: req.user_id, email, ...updateData }).select("id").single();
      if (profileWrite.error) {
        return new Response(JSON.stringify({ error: profileWrite.error.message }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: statusErr } = await adminClient
        .from("profile_update_requests")
        .update({ status: "approved", admin_notes: notes || "", reviewed_by: callerId, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("id", requestId);
      if (statusErr) {
        return new Response(JSON.stringify({ error: statusErr.message }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true, profileId: profileWrite.data.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: get-users-auth-info
    if (action === "get-users-auth-info") {
      const ids: string[] = userIds || [];
      if (ids.length === 0) {
        return new Response(JSON.stringify({ users: {} }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const results: Record<string, { last_sign_in_at: string | null; banned: boolean }> = {};
      await Promise.all(
        ids.map(async (id: string) => {
          try {
            const { data, error } = await adminClient.auth.admin.getUserById(id);
            if (!error && data?.user) {
              results[id] = {
                last_sign_in_at: data.user.last_sign_in_at || null,
                banned: data.user.banned_until
                  ? new Date(data.user.banned_until).getTime() > Date.now()
                  : false,
              };
            }
          } catch { /* skip */ }
        })
      );
      return new Response(JSON.stringify({ users: results }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: toggle-ban
    if (action === "toggle-ban") {
      if (!userId) {
        return new Response(JSON.stringify({ error: "userId required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: userData, error: getErr } = await adminClient.auth.admin.getUserById(userId);
      if (getErr || !userData?.user) {
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const isBanned = userData.user.banned_until
        ? new Date(userData.user.banned_until).getTime() > Date.now()
        : false;
      const { error } = await adminClient.auth.admin.updateUserById(userId, {
        ban_duration: isBanned ? "none" : "876000h",
      });
      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ success: true, banned: !isBanned }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: reset-password
    if (action === "reset-password") {
      if (!userId) {
        return new Response(JSON.stringify({ error: "userId required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: userData } = await adminClient.auth.admin.getUserById(userId);
      if (!userData?.user?.email) {
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { error } = await adminClient.auth.resetPasswordForEmail(userData.user.email);
      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: create-agent — admin creates an agent user account
    if (action === "create-agent") {
      const { email, password, agentCode, companyName, contactPerson, phone, country, forcePasswordChange } = body;
      if (!email || !password || !agentCode || !companyName || !contactPerson) {
        return new Response(JSON.stringify({ error: "Missing required fields" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Create auth user with auto-confirm
      const { data: newUser, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { first_name: contactPerson, last_name: companyName, agent_code: agentCode, must_change_password: !!forcePasswordChange },
      });
      if (createErr) {
        return new Response(JSON.stringify({ error: createErr.message }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const newUserId = newUser.user.id;

      // Assign agent role
      await adminClient.from("user_roles").insert({ user_id: newUserId, role: "agent" });

      // Create agent_applications record as approved
      await adminClient.from("agent_applications").insert({
        user_id: newUserId,
        company_name: companyName,
        contact_person: contactPerson,
        email,
        phone: phone || '',
        country: country || '',
        status: 'approved',
        agent_code: agentCode,
      });

      return new Response(JSON.stringify({ success: true, userId: newUserId, agentCode }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = msg.includes("Unauthorized") ? 401 : msg.includes("Forbidden") ? 403 : 500;
    return new Response(JSON.stringify({ error: msg }), {
      status, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
