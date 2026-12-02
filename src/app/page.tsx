"use client";

import { supabase } from "@/lib/supabase/client";

export default function Home() {
  const testConnection = async () => {
    const { error } = await supabase
      .from("products")
      .select("*")
      .limit(1);

    if (error) {
      console.log("Supabase response:", error.message);
      alert(`Supabase connected.\n\nDatabase response: ${error.message}`);
      return;
    }

    alert("Supabase connected successfully!");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Man Matters Support</h1>

        <p className="mt-3 text-slate-400">
          Supabase connection test
        </p>

        <button
          onClick={testConnection}
          className="mt-6 rounded-lg bg-white px-5 py-3 font-semibold text-slate-950 hover:bg-slate-200"
        >
          Test Supabase Connection
        </button>
      </div>
    </main>
  );
}