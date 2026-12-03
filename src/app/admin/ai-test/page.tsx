"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

export default function AITestPage() {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function generateEmbeddings() {
    try {
      setLoading(true);
      setResult("Generating embeddings...");

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw new Error(sessionError.message);
      }

      if (!session?.access_token) {
        throw new Error(
          "No active admin session. Please log in again."
        );
      }

      const response = await fetch("/api/ai/embed", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Embedding generation failed."
        );
      }

      setResult(JSON.stringify(data, null, 2));
    } catch (error) {
      setResult(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-semibold">
        AI Embedding Test
      </h1>

      <p className="mt-2 text-sm text-muted-foreground">
        Generate embeddings for product knowledge.
      </p>

      <button
        onClick={generateEmbeddings}
        disabled={loading}
        className="mt-6 rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading
          ? "Generating..."
          : "Generate Embeddings"}
      </button>

      {result && (
        <pre className="mt-6 overflow-auto rounded-lg bg-muted p-4 text-sm">
          {result}
        </pre>
      )}
    </div>
  );
}