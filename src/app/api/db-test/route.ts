import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, name, slug, price, category")
      .order("name");

    if (productsError) {
      return NextResponse.json(
        {
          success: false,
          step: "products",
          error: productsError.message,
        },
        { status: 500 }
      );
    }

    const { data: faqs, error: faqsError } = await supabase
      .from("product_faqs")
      .select("id, question, answer")
      .limit(5);

    if (faqsError) {
      return NextResponse.json(
        {
          success: false,
          step: "product_faqs",
          error: faqsError.message,
        },
        { status: 500 }
      );
    }

    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select("id, order_number, order_status")
      .limit(5);

    return NextResponse.json({
      success: true,
      productsCount: products?.length ?? 0,
      faqCount: faqs?.length ?? 0,
      ordersCount: orders?.length ?? 0,
      products,
      faqs,
      ordersError: ordersError?.message ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown server error",
      },
      { status: 500 }
    );
  }
}