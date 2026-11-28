"use client";

import { ArrowLeft, PackageSearch } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function TrackPage() {
  const [orderNumber, setOrderNumber] = useState("");

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-950">
            <PackageSearch className="h-7 w-7" />
          </div>

          <h1 className="mt-6 text-3xl font-bold">Track your order</h1>

          <p className="mt-3 text-slate-400">
            Enter your order number to view your order status and delivery
            information.
          </p>

          <div className="mt-8">
            <label
              htmlFor="order-number"
              className="mb-2 block text-sm font-medium"
            >
              Order Number
            </label>

            <input
              id="order-number"
              type="text"
              value={orderNumber}
              onChange={(event) => setOrderNumber(event.target.value)}
              placeholder="e.g. MM102938"
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-white/30"
            />
          </div>

          <button
            disabled={!orderNumber.trim()}
            className="mt-5 w-full rounded-xl bg-white px-5 py-3 font-semibold text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Track Order
          </button>
        </div>
      </div>
    </main>
  );
}