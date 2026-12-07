// @ts-ignore: Supabase Edge Functions resolve npm imports through Deno.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status: number) {
    return Response.json(body, { status, headers: corsHeaders});
}

declare const Deno: {
    serve: (handler: (request: Request) => Promise<unknown>) => void;
    env: {
        get: (name: string) => string | undefined;
    };
};

Deno.serve(async (request: Request) => {
    if(request.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    if(request.method !== "POST") {
        return json({ error: "Use POST to delete your account." }, 405);
    }

    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
        return json({ error: "A signed-in user's access token is required."}, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
        console.error("Missing Supabase environment variables.");
        return json({ error: "Server configuration error."}, 500);
    }

    // Verify the access token and get the user ID from Supabase Auth.
    const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authorization } },
        auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: { user }, error: userError } = await userClient.auth.getUser();

    if (userError || !user) {
        return json({ error: "Invalid or expired access token." }, 401);
    }

    // This privilegfed client stays inside the Edge Function.
    const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });

    // The jobs table restricts deleting a client that still has jobs.
    const { error: jobsError } = await admin
        .from("jobs")
        .delete()
        .eq("user_id", user.id);

    if (jobsError) {
        console.error("Could not delete user's jobs:", jobsError);
        return json({ error: "Could not delete account data" }, 500);
    }

    const { error: clientsError } = await admin
        .from("clients")
        .delete()
        .eq("user_id", user.id);

    if (clientsError) {
        console.error("Could not delete user's clients:", clientsError);
        return json({ error: "Could not delete account data" }, 500);
    }

    // Supabase requires a server-sdie secrect key for Auth admin deletetion.
    const { error: deleteUserError } = await admin.auth.admin.deleteUser(user.id);

    if (deleteUserError) {
        console.error("Could not delete Auth user:", deleteUserError);
        return json({ error: "Data was removed, but the account could not be deleted. Try again." }, 500);
    }

    return json({ success: true, message: "Account and related data deleted." }, 200);
});