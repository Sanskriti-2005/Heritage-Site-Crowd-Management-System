

"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  RefreshCw,
  MapPin,
  Users,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  QrCode,
  UserRound,
  History,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

type CrowdSite = {
  id: string;
  name: string;
  city: string;
  capacity: number;
  currentOccupancy: number | null;
  qrOccupancy: number | null;
  manualOccupancy: number | null;
  occupancyPercent: number | null;
  level: string | null;
  lastUpdatedAt: string | null;
  source: string | null;
};

type PendingUpdate = {
  id: string;
  reportedOccupancy: number;
  reason: string | null;
  submittedAt: string;
  site: {
    name: string;
    city: string;
    maxCapacity: number;
  };
  submittedBy: {
    name: string | null;
    loginId: string | null;
  };
};

type Adjustment = {
  id: string;
  change: number;
  manualOccupancyAfter: number;
  totalOccupancyAfter: number;
  createdAt: string;
  site: {
    name: string;
    city: string;
  };
  staff: {
    name: string;
  };
};

type CrowdData = {
  sites: CrowdSite[];
  pendingUpdates: number;
  adjustments: Adjustment[];
};

const levelStyles: Record<string, string> = {
  LOW: "bg-green-500/10 text-green-600",
  MEDIUM: "bg-amber-500/10 text-amber-600",
  HIGH: "bg-orange-500/10 text-orange-600",
  CRITICAL: "bg-red-500/10 text-red-600",
};

export default function CrowdMonitoringPage() {
  const [data, setData] = useState<CrowdData>({
    sites: [],
    pendingUpdates: 0,
    adjustments: [],
  });

  const [updates, setUpdates] = useState<PendingUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const fetchCrowdData = useCallback(async () => {
    try {
      setError("");

      const [crowdResponse, updatesResponse] = await Promise.all([
        fetch("/api/admin/crowd", { cache: "no-store" }),
        fetch("/api/admin/crowd/updates", { cache: "no-store" }),
      ]);

      if (!crowdResponse.ok || !updatesResponse.ok) {
        throw new Error("Unable to fetch crowd information.");
      }

      const crowdResult = await crowdResponse.json();
      const updatesResult = await updatesResponse.json();

      setData({
        sites: crowdResult.sites ?? [],
        pendingUpdates: crowdResult.pendingUpdates ?? 0,
        adjustments: crowdResult.adjustments ?? [],
      });

      setUpdates(updatesResult.updates ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCrowdData();
  }, [fetchCrowdData]);

  async function reviewUpdate(
    id: string,
    action: "APPROVED" | "REJECTED"
  ) {
    try {
      setError("");
      setReviewingId(id);

      const response = await fetch(`/api/admin/crowd/updates/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to review this report.");
      }

      await fetchCrowdData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setReviewingId(null);
    }
  }

  const initializedSites = data.sites.filter(
    (site) => site.currentOccupancy !== null
  ).length;

  const totalOccupancy = data.sites.reduce(
    (total, site) => total + (site.currentOccupancy ?? 0),
    0
  );

  const totalQrOccupancy = data.sites.reduce(
    (total, site) => total + (site.qrOccupancy ?? 0),
    0
  );

  const totalManualOccupancy = data.sites.reduce(
    (total, site) => total + (site.manualOccupancy ?? 0),
    0
  );

  const totalCapacity = data.sites.reduce(
    (total, site) => total + site.capacity,
    0
  );

  function formatNumber(value: number) {
    return value.toLocaleString("en-IN");
  }

  function formatDate(date: string | null) {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-600">
              <Activity size={20} />
              <span className="text-sm font-semibold uppercase tracking-wider">
                Monitoring Centre
              </span>
            </div>

            <h1 className="mt-2 text-3xl font-bold">
              Crowd Monitoring
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Monitor QR entries, manual visitor counts and crowd conditions
              across heritage sites.
            </p>
          </div>

          <button
            onClick={fetchCrowdData}
            disabled={loading || reviewingId !== null}
            className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Overall occupancy summary */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          title="Total Heritage Sites"
          value={formatNumber(data.sites.length)}
          icon={<MapPin size={22} />}
        />

        <SummaryCard
          title="Initialized Sites"
          value={formatNumber(initializedSites)}
          icon={<Activity size={22} />}
        />

        <SummaryCard
          title="Total Occupancy"
          value={
            initializedSites > 0
              ? formatNumber(totalOccupancy)
              : "Unavailable"
          }
          icon={<Users size={22} />}
        />

        <SummaryCard
          title="QR Visitors"
          value={
            initializedSites > 0
              ? formatNumber(totalQrOccupancy)
              : "Unavailable"
          }
          icon={<QrCode size={22} />}
        />

        <SummaryCard
          title="Manual Visitors"
          value={
            initializedSites > 0
              ? formatNumber(totalManualOccupancy)
              : "Unavailable"
          }
          icon={<UserRound size={22} />}
        />
      </section>

      {/* Overall occupancy breakdown */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Occupancy Breakdown</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Combined visitor occupancy from QR scanning and manual counting.
            </p>
          </div>

          <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600">
            {initializedSites} of {data.sites.length} sites initialized
          </span>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-5">
            <div className="flex items-center gap-2 text-blue-600">
              <QrCode size={20} />
              <span className="font-semibold">QR Visitors</span>
            </div>
            <p className="mt-3 text-3xl font-bold">
              {formatNumber(totalQrOccupancy)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Automatically updated through QR entry and exit scans.
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
            <div className="flex items-center gap-2 text-amber-600">
              <UserRound size={20} />
              <span className="font-semibold">Manual Visitors</span>
            </div>
            <p className="mt-3 text-3xl font-bold">
              {formatNumber(totalManualOccupancy)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Updated by staff using the manual visitor counter.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-lg bg-muted/50 p-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium">Combined Occupancy</span>
            <strong className="text-lg">
              {formatNumber(totalOccupancy)}
              {totalCapacity > 0 && (
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  / {formatNumber(totalCapacity)}
                </span>
              )}
            </strong>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-amber-500 transition-all"
              style={{
                width: `${
                  totalCapacity > 0
                    ? Math.min((totalOccupancy / totalCapacity) * 100, 100)
                    : 0
                }%`,
              }}
            />
          </div>

          <p className="mt-2 text-right text-xs text-muted-foreground">
            {totalCapacity > 0
              ? `${((totalOccupancy / totalCapacity) * 100).toFixed(1)}% of combined site capacity`
              : "Capacity unavailable"}
          </p>
        </div>
      </section>

      {/* Site-wise crowd status */}
      <section className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-bold">Site-wise Crowd Status</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Separate QR and manual counts with combined occupancy for each site.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Loading crowd information...
          </div>
        ) : data.sites.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No active heritage sites found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-5 py-4 font-semibold">Heritage Site</th>
                  <th className="px-5 py-4 font-semibold">QR Visitors</th>
                  <th className="px-5 py-4 font-semibold">Manual Visitors</th>
                  <th className="px-5 py-4 font-semibold">Total Occupancy</th>
                  <th className="px-5 py-4 font-semibold">Capacity</th>
                  <th className="px-5 py-4 font-semibold">Occupancy %</th>
                  <th className="px-5 py-4 font-semibold">Crowd Level</th>
                  <th className="px-5 py-4 font-semibold">Last Updated</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {data.sites.map((site) => (
                  <tr key={site.id} className="hover:bg-muted/30">
                    <td className="px-5 py-5">
                      <p className="font-semibold">{site.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {site.city}
                      </p>
                    </td>

                    <td className="px-5 py-5 font-medium text-blue-600">
                      {site.qrOccupancy === null
                        ? "—"
                        : formatNumber(site.qrOccupancy)}
                    </td>

                    <td className="px-5 py-5 font-medium text-amber-600">
                      {site.manualOccupancy === null
                        ? "—"
                        : formatNumber(site.manualOccupancy)}
                    </td>

                    <td className="px-5 py-5 font-bold">
                      {site.currentOccupancy === null
                        ? "Not initialized"
                        : formatNumber(site.currentOccupancy)}
                    </td>

                    <td className="px-5 py-5">
                      {formatNumber(site.capacity)}
                    </td>

                    <td className="px-5 py-5">
                      {site.occupancyPercent === null
                        ? "—"
                        : `${site.occupancyPercent}%`}
                    </td>

                    <td className="px-5 py-5">
                      {site.level ? (
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            levelStyles[site.level] ??
                            "bg-muted text-muted-foreground"
                          }`}
                        >
                          {site.level}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          Unavailable
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-5 text-xs text-muted-foreground">
                      {formatDate(site.lastUpdatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Manual adjustment history */}
      <section className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <div className="flex items-center gap-2">
            <History size={20} className="text-amber-600" />
            <h2 className="text-lg font-bold">
              Manual Adjustment History
            </h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Track every manual visitor count change made by staff.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Loading adjustment history...
          </div>
        ) : data.adjustments.length === 0 ? (
          <div className="p-10 text-center">
            <History
              className="mx-auto text-muted-foreground"
              size={30}
            />
            <p className="mt-3 font-medium">No manual adjustments yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Staff counter changes will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-5 py-4 font-semibold">Heritage Site</th>
                  <th className="px-5 py-4 font-semibold">Staff Member</th>
                  <th className="px-5 py-4 font-semibold">Adjustment</th>
                  <th className="px-5 py-4 font-semibold">Manual Count After</th>
                  <th className="px-5 py-4 font-semibold">Total After</th>
                  <th className="px-5 py-4 font-semibold">Date & Time</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {data.adjustments.map((adjustment) => (
                  <tr key={adjustment.id} className="hover:bg-muted/30">
                    <td className="px-5 py-4">
                      <p className="font-semibold">
                        {adjustment.site.name}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {adjustment.site.city}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      {adjustment.staff.name}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                          adjustment.change > 0
                            ? "bg-green-500/10 text-green-600"
                            : "bg-red-500/10 text-red-600"
                        }`}
                      >
                        {adjustment.change > 0 ? (
                          <TrendingUp size={14} />
                        ) : (
                          <TrendingDown size={14} />
                        )}
                        {adjustment.change > 0 ? "+" : ""}
                        {adjustment.change}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-medium">
                      {formatNumber(adjustment.manualOccupancyAfter)}
                    </td>

                    <td className="px-5 py-4 font-bold">
                      {formatNumber(adjustment.totalOccupancyAfter)}
                    </td>

                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      {formatDate(adjustment.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Existing pending staff reports */}
      <section className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Pending Staff Reports</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Existing staff-submitted reports awaiting administrator review.
              </p>
            </div>

            <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600">
              {updates.length} Pending
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Loading staff reports...
          </div>
        ) : updates.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle className="mx-auto text-green-600" size={30} />
            <p className="mt-3 font-medium">No pending reports</p>
            <p className="mt-1 text-sm text-muted-foreground">
              New staff reports will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {updates.map((update) => (
              <div
                key={update.id}
                className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-2">
                  <div>
                    <h3 className="font-semibold">{update.site.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {update.site.city}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    <p>
                      <span className="text-muted-foreground">
                        Reported occupancy:{" "}
                      </span>
                      <strong>
                        {formatNumber(update.reportedOccupancy)}
                      </strong>
                    </p>

                    <p>
                      <span className="text-muted-foreground">
                        Site capacity:{" "}
                      </span>
                      <strong>
                        {formatNumber(update.site.maxCapacity)}
                      </strong>
                    </p>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Submitted by:{" "}
                    {update.submittedBy.name ||
                      update.submittedBy.loginId ||
                      "Staff"}
                    {" · "}
                    {formatDate(update.submittedAt)}
                  </p>

                  {update.reason && (
                    <p className="text-sm text-muted-foreground">
                      Reason: {update.reason}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 gap-3">
                  <button
                    onClick={() => reviewUpdate(update.id, "APPROVED")}
                    disabled={reviewingId !== null}
                    className="flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    <CheckCircle size={16} />
                    {reviewingId === update.id ? "Processing..." : "Approve"}
                  </button>

                  <button
                    onClick={() => reviewUpdate(update.id, "REJECTED")}
                    disabled={reviewingId !== null}
                    className="flex items-center justify-center gap-2 rounded-lg border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <XCircle size={16} />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 text-amber-600" size={21} />
          <div>
            <h3 className="font-semibold">Occupancy tracking</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Total occupancy combines visitors recorded through QR scans
              and the staff manual counter. Manual changes are recorded
              separately in the adjustment history for administrator review.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600">
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold">{value}</p>
    </div>
  );
}
