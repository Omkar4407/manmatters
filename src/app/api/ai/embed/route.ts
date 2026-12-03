import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { generateEmbedding } from "@/lib/ollama";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
}

if (!serviceRoleKey) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}

const supabaseAdmin = createClient(
  supabaseUrl,
  serviceRoleKey
);

export async function POST(request: NextRequest) {
  try {
    // -----------------------------------------
    // 1. Get authenticated Supabase user
    // -----------------------------------------

    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const token = authorization.replace(
      "Bearer ",
      ""
    );

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // -----------------------------------------
    // 2. Check admin profile using EMAIL
    // -----------------------------------------

    if (!user.email) {
      return NextResponse.json(
        { error: "Authenticated user has no email" },
        { status: 403 }
      );
    }

    const {
      data: adminProfile,
      error: adminError,
    } = await supabaseAdmin
      .from("admin_profiles")
      .select("id, email, role")
      .eq("email", user.email)
      .eq("role", "admin")
      .maybeSingle();

    if (adminError) {
      console.error(
        "Admin profile query failed:",
        adminError
      );

      return NextResponse.json(
        { error: "Failed to verify admin access" },
        { status: 500 }
      );
    }

    if (!adminProfile) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    // -----------------------------------------
    // 3. Get knowledge chunks without embeddings
    // -----------------------------------------

    const {
      data: knowledge,
      error: knowledgeError,
    } = await supabaseAdmin
      .from("product_knowledge")
      .select("id, content")
      .is("embedding", null)
      .limit(100);

    if (knowledgeError) {
      return NextResponse.json(
        {
          error: `Failed to load knowledge: ${knowledgeError.message}`,
        },
        { status: 500 }
      );
    }

    if (!knowledge || knowledge.length === 0) {
      return NextResponse.json({
        success: true,
        processed: 0,
        total: 0,
        message:
          "All knowledge chunks already have embeddings.",
      });
    }

    // -----------------------------------------
    // 4. Generate and save embeddings
    // -----------------------------------------

    let processed = 0;

    for (const item of knowledge) {
      console.log(
        `Generating embedding ${processed + 1}/${knowledge.length}...`
      );

      const embedding =
        await generateEmbedding(item.content);

      if (embedding.length !== 768) {
        throw new Error(
          `Expected a 768-dimensional embedding, received ${embedding.length}.`
        );
      }

      const { error: updateError } =
        await supabaseAdmin
          .from("product_knowledge")
          .update({
            embedding,
          })
          .eq("id", item.id);

      if (updateError) {
        throw new Error(
          `Failed to save embedding for ${item.id}: ${updateError.message}`
        );
      }

      processed++;
    }

    return NextResponse.json({
      success: true,
      processed,
      total: knowledge.length,
    });
  } catch (error) {
    console.error(
      "Embedding generation error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate embeddings",
      },
      { status: 500 }
    );
  }
}