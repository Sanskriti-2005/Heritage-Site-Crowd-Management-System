
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  MapPin,
  Users,
} from "lucide-react";

type CrowdReport = {
  id: string;
  reportedOccupancy: number;
  reason: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  submittedAt: string;
  reviewedAt: string | null;
  site: {
    name: string;
    city: string;
  };
};

type ReportSummary = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

const initialSummary: ReportSummary = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusBadge({
  status,
}: {
  status: CrowdReport["status"];
}) {
  const styles = {
    PENDING:
      "bg-amber-500/10 text-amber-600 border-amber-500/30",
    APPROVED:
      "bg-green-500/10 text-green-600 border-green-500/30",
    REJECTED:
      "bg-red-500/10 text-red-600 border-red-500/30",
  };

  const icons = {
    PENDING: Clock,
    APPROVED: CheckCircle,
    REJECTED: XCircle,
  };

  const Icon = icons[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      <Icon size={14} />
      {status}
    </span>
  );
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {title}
        </p>
        <Icon size={20} className={color} />
      </div>

      <p className={`mt-3 text-3xl font-bold ${color}`}>
        {value}
      </p>
    </div>
  );
}

export default function StaffReportsPage() {
  const [reports, setReports] = useState<CrowdReport[]>([]);
  const [summary, setSummary] = useState<ReportSummary>(
    initialSummary
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "/api/staff/crowd/reports",
        {
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to load crowd reports."
        );
      }

      setReports(result.reports || []);
      setSummary(result.summary || initialSummary);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      {/* Page Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-600">
            <ClipboardList size={20} />
            <span className="text-sm font-semibold uppercase tracking-wider">
              Crowd Management
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-bold">
            My Crowd Reports
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Track the approval status of crowd reports submitted
            by you.
          </p>
        </div>

        <button
          onClick={fetchReports}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Reports"
          value={summary.total}
          icon={ClipboardList}
          color="text-foreground"
        />

        <SummaryCard
          title="Pending"
          value={summary.pending}
          icon={Clock}
          color="text-amber-600"
        />

        <SummaryCard
          title="Approved"
          value={summary.approved}
          icon={CheckCircle}
          color="text-green-600"
        />

        <SummaryCard
          title="Rejected"
          value={summary.rejected}
          icon={XCircle}
          color="text-red-600"
        />
      </section>

      {/* Reports Section */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <h2 className="text-xl font-bold">
            Submitted Reports
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Your crowd reports and their latest review status.
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Loading your crowd reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList
              size={38}
              className="mx-auto text-muted-foreground"
            />

            <h3 className="mt-4 font-semibold">
              No Reports Yet
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              Your submitted crowd reports will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {reports.map((report) => (
              <article
                key={report.id}
                className="space-y-4 p-5 transition hover:bg-muted/30"
              >
                {/* Site and Status */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">
                      {report.site.name}
                    </h3>

                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin size={14} />
                      {report.site.city}
                    </p>
                  </div>

                  <StatusBadge status={report.status} />
                </div>

                {/* Report Details */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
                    <Users
                      className="text-amber-600"
                      size={20}
                    />

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Reported Occupancy
                      </p>

                      <p className="font-bold">
                        {report.reportedOccupancy} visitors
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
                    <Clock
                      className="text-amber-600"
                      size={20}
                    />

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Submitted On
                      </p>

                      <p className="text-sm font-medium">
                        {formatDate(report.submittedAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Remarks */}
                {report.reason && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">
                      REMARKS
                    </p>

                    <p className="mt-1 text-sm">
                      {report.reason}
                    </p>
                  </div>
                )}

                {/* Review Information */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div className="text-xs text-muted-foreground">
                    {report.reviewedAt ? (
                      <>
                        Reviewed on:{" "}
                        {formatDate(report.reviewedAt)}
                      </>
                    ) : (
                      "Awaiting admin review"
                    )}
                  </div>

                  {report.status === "APPROVED" && (
                    <span className="text-xs font-medium text-green-600">
                      Your report was approved.
                    </span>
                  )}

                  {report.status === "REJECTED" && (
                    <span className="text-xs font-medium text-red-600">
                      Your report was rejected.
                    </span>
                  )}

                  {report.status === "PENDING" && (
                    <span className="text-xs font-medium text-amber-600">
                      Under review
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
