
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MapPin,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Users,
  ShieldCheck,
  ScanLine,
  ArrowRight,
  Plus,
  Minus,
  TrendingUp,
  QrCode,
  UserRound,
} from "lucide-react";
import Link from "next/link";

type AssignedSite = {
  id: string;
  name: string;
  city: string;
  maxCapacity: number;
};

type CrowdState = {
  qrOccupancy: number;
  manualOccupancy: number;
  currentOccupancy: number;
};

type DashboardData = {
  site: AssignedSite | null;
  crowdState: CrowdState | null;
};

export default function StaffDashboardPage() {
  const [site, setSite] = useState<AssignedSite | null>(null);
  const [crowdState, setCrowdState] = useState<CrowdState | null>(null);
  const [loading, setLoading] = useState(true);
  const [adjusting, setAdjusting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/staff/crowd/manual", {
        cache: "no-store",
      });

      const result: DashboardData & { error?: string } =
        await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load crowd information.");
      }

      setSite(result.site);
      setCrowdState(result.crowdState);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  async function adjustManualOccupancy(change: 1 | -1) {
    if (!site || !crowdState || adjusting) return;

    const total =
      crowdState.qrOccupancy + crowdState.manualOccupancy;

    if (change === 1 && total >= site.maxCapacity) {
      setError("The site has reached its maximum capacity.");
      return;
    }

    if (change === -1 && crowdState.manualOccupancy <= 0) {
      setError("Manual visitor count cannot go below zero.");
      return;
    }

    try {
      setAdjusting(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/staff/crowd/manual", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ change }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update visitor count.");
      }

      setCrowdState(result.crowdState);

      setSuccess(
        change === 1
          ? "Manual visitor count increased successfully."
          : "Manual visitor count decreased successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setAdjusting(false);
    }
  }

  const totalOccupancy =
    crowdState
      ? crowdState.qrOccupancy + crowdState.manualOccupancy
      : 0;

  const occupancyPercent =
    site && site.maxCapacity > 0
      ? (totalOccupancy / site.maxCapacity) * 100
      : 0;

  const crowdLevel =
    occupancyPercent >= 90
      ? "Critical"
      : occupancyPercent >= 75
        ? "High"
        : occupancyPercent >= 50
          ? "Medium"
          : "Low";

  const crowdColor =
    occupancyPercent >= 90
      ? "text-red-500"
      : occupancyPercent >= 75
        ? "text-orange-500"
        : occupancyPercent >= 50
          ? "text-yellow-500"
          : "text-green-500";

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-600">
            <ShieldCheck size={20} />
            <span className="text-sm font-semibold uppercase tracking-wider">
              Staff Portal
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-bold">
            Staff Dashboard
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage visitor entry and monitor live site occupancy.
          </p>
        </div>

        <button
          onClick={fetchDashboard}
          disabled={loading || adjusting}
          className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-600">
          <CheckCircle size={20} />
          {success}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Loading your assigned site...
        </div>
      ) : !site ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-8 text-center">
          <MapPin className="mx-auto text-amber-600" size={32} />
          <h2 className="mt-3 text-lg font-bold">
            No Site Assigned
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Please contact your Admin to get a heritage site assigned to your account.
          </p>
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 text-amber-600">
              <MapPin size={20} />
              <h2 className="text-lg font-bold">
                Your Assigned Site
              </h2>
            </div>

            <h3 className="mt-4 text-2xl font-bold">
              {site.name}
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              {site.city}
            </p>

            <div className="mt-5 flex items-center gap-3 rounded-lg bg-muted p-4">
              <Users size={22} className="text-amber-600" />
              <div>
                <p className="text-xs text-muted-foreground">
                  Maximum Site Capacity
                </p>
                <p className="text-xl font-bold">
                  {site.maxCapacity.toLocaleString()}
                </p>
              </div>
            </div>
          </section>

          {!crowdState ? (
            <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
              <AlertCircle className="text-amber-600" size={24} />
              <h2 className="mt-3 font-bold">
                Occupancy Not Initialized
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Contact your Admin to initialize crowd occupancy for this site.
              </p>
            </section>
          ) : (
            <>
              <section className="rounded-xl border border-border bg-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-amber-600">
                      <TrendingUp size={20} />
                      <h2 className="text-lg font-bold">
                        Live Crowd Overview
                      </h2>
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Combined occupancy from QR scans and manual counting.
                    </p>
                  </div>

                  <span className={`rounded-full bg-muted px-3 py-1 text-sm font-semibold ${crowdColor}`}>
                    {crowdLevel} Crowd
                  </span>
                </div>

                <div className="mt-6">
                  <p className="text-sm text-muted-foreground">
                    Current Total Occupancy
                  </p>

                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-4xl font-bold tabular-nums">
                      {totalOccupancy.toLocaleString()}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      / {site.maxCapacity.toLocaleString()} visitors
                    </span>
                  </div>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        occupancyPercent >= 90
                          ? "bg-red-500"
                          : occupancyPercent >= 75
                            ? "bg-orange-500"
                            : occupancyPercent >= 50
                              ? "bg-yellow-500"
                              : "bg-green-500"
                      }`}
                      style={{
                        width: `${Math.min(occupancyPercent, 100)}%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-right text-xs text-muted-foreground">
                    {occupancyPercent.toFixed(1)}% capacity used
                  </p>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-5">
                    <div className="flex items-center gap-2 text-blue-500">
                      <QrCode size={20} />
                      <span className="text-sm font-semibold">
                        QR Visitors
                      </span>
                    </div>

                    <p className="mt-3 text-3xl font-bold tabular-nums">
                      {crowdState.qrOccupancy}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Automatically updated through QR scans
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
                    <div className="flex items-center gap-2 text-amber-600">
                      <UserRound size={20} />
                      <span className="text-sm font-semibold">
                        Manual Visitors
                      </span>
                    </div>

                    <p className="mt-3 text-3xl font-bold tabular-nums">
                      {crowdState.manualOccupancy}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Updated by staff using the manual counter
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
                <div className="flex items-center gap-2 text-amber-600">
                  <Users size={22} />
                  <h2 className="text-xl font-bold">
                    Manual Visitor Counter
                  </h2>
                </div>

                <p className="mt-2 text-sm text-muted-foreground">
                  Use this counter for visitors entering or leaving without QR scanning.
                </p>

                <div className="mt-6 flex flex-col items-center gap-5 rounded-xl border border-border bg-card p-6">
                  <p className="text-sm font-medium text-muted-foreground">
                    Manual Visitor Count
                  </p>

                  <p className="text-5xl font-bold tabular-nums">
                    {crowdState.manualOccupancy}
                  </p>

                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => adjustManualOccupancy(-1)}
                      disabled={
                        adjusting ||
                        crowdState.manualOccupancy <= 0
                      }
                      aria-label="Decrease manual visitor count"
                      className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-muted transition hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus size={24} />
                    </button>

                    <button
                      type="button"
                      onClick={() => adjustManualOccupancy(1)}
                      disabled={
                        adjusting ||
                        totalOccupancy >= site.maxCapacity
                      }
                      aria-label="Increase manual visitor count"
                      className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-500 text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {adjusting ? (
                        <RefreshCw size={24} className="animate-spin" />
                      ) : (
                        <Plus size={24} />
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-center text-muted-foreground">
                    − Decrease for an exit · + Increase for an entry
                  </p>

                  {totalOccupancy >= site.maxCapacity && (
                    <p className="text-sm font-medium text-red-500">
                      Maximum site capacity reached. New entries are disabled.
                    </p>
                  )}
                </div>
              </section>
            </>
          )}

          <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-500/15 p-3 text-amber-600">
                  <ScanLine size={28} />
                </div>

                <div>
                  <h2 className="text-xl font-bold">
                    Visitor QR Scanner
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Scan visitor tickets to record QR entry and exit.
                  </p>
                </div>
              </div>

              <Link
                href="/staff/scan"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 font-semibold text-black transition hover:bg-amber-400"
              >
                Open Scanner
                <ArrowRight size={18} />
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
