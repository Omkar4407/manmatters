"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  LogOut,
  Package,
  Users,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AdminStats = {
  totalCustomers: number;
  totalOrders: number;
  totalTickets: number;
  activeTickets: number;
  urgentTickets: number;
  resolvedTickets: number;
};

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  const [adminEmail, setAdminEmail] = useState("");
  const [stats, setStats] = useState<AdminStats | null>(null);

  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAdminDashboard() {
      setLoading(true);
      setError("");

      // Check current authenticated user.
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/admin/login");
        return;
      }

      // Verify admin profile.
      const { data: adminProfile, error: profileError } =
        await supabase
          .from("admin_profiles")
          .select("email, role")
          .eq("id", user.id)
          .eq("role", "admin")
          .maybeSingle();

      if (profileError || !adminProfile) {
        await supabase.auth.signOut();
        router.replace("/admin/login");
        return;
      }

      setAdminEmail(adminProfile.email);
      setLoading(false);

      // Get the current access token.
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        await supabase.auth.signOut();
        router.replace("/admin/login");
        return;
      }

      // Request dashboard statistics.
      setStatsLoading(true);

      const response = await fetch("/api/admin/stats", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(
          result.error || "Unable to load dashboard statistics."
        );
        setStatsLoading(false);
        return;
      }

      setStats(result.stats);
      setStatsLoading(false);
    }

    loadAdminDashboard();
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-muted/30 flex items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Checking admin access...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div>
            <h1 className="text-lg font-semibold">
              Man Matters Admin
            </h1>

            <p className="text-xs text-muted-foreground">
              Customer Care Dashboard
            </p>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-muted-foreground sm:block">
              {adminEmail}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Dashboard */}
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold">
            Dashboard
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Overview of your customer care operations.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Main Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          {/* Customers */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Customers
              </CardTitle>

              <Users className="h-5 w-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <div className="text-3xl font-bold">
                {statsLoading ? "..." : stats?.totalCustomers ?? 0}
              </div>

              <p className="mt-1 text-xs text-muted-foreground">
                Total registered customers
              </p>
            </CardContent>
          </Card>

          {/* Orders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Orders
              </CardTitle>

              <Package className="h-5 w-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <div className="text-3xl font-bold">
                {statsLoading ? "..." : stats?.totalOrders ?? 0}
              </div>

              <p className="mt-1 text-xs text-muted-foreground">
                Total orders
              </p>
            </CardContent>
          </Card>

          {/* Tickets */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Support Tickets
              </CardTitle>

              <ClipboardList className="h-5 w-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <div className="text-3xl font-bold">
                {statsLoading ? "..." : stats?.totalTickets ?? 0}
              </div>

              <p className="mt-1 text-xs text-muted-foreground">
                Total support tickets
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Ticket Status */}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {/* Active */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Active Tickets
              </CardTitle>

              <ClipboardList className="h-5 w-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <div className="text-3xl font-bold">
                {statsLoading ? "..." : stats?.activeTickets ?? 0}
              </div>

              <p className="mt-1 text-xs text-muted-foreground">
                Open, under review or in progress
              </p>
            </CardContent>
          </Card>

          {/* Urgent */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Urgent Tickets
              </CardTitle>

              <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <div className="text-3xl font-bold">
                {statsLoading ? "..." : stats?.urgentTickets ?? 0}
              </div>

              <p className="mt-1 text-xs text-muted-foreground">
                Active urgent issues requiring attention
              </p>
            </CardContent>
          </Card>

          {/* Resolved */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Resolved
              </CardTitle>

              <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <div className="text-3xl font-bold">
                {statsLoading ? "..." : stats?.resolvedTickets ?? 0}
              </div>

              <p className="mt-1 text-xs text-muted-foreground">
                Resolved or closed tickets
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Welcome / Next */}
        <Card className="mt-6">
  <CardHeader>
    <CardTitle>Customer Care Overview</CardTitle>
  </CardHeader>

  <CardContent>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Review customer issues, investigate support requests
        and manage ticket resolution.
      </p>

      <Button
        onClick={() => router.push("/admin/tickets")}
      >
        <ClipboardList className="mr-2 h-4 w-4" />
        Manage Tickets
      </Button>
    </div>
  </CardContent>
</Card>
      </div>
    </main>
  );
}