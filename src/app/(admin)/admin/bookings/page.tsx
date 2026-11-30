
"use client";

import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ClipboardList,
  MapPin,
  CalendarDays,
  Users,
  IndianRupee,
  AlertCircle,
  X,
} from "lucide-react";

type RecentBooking = {
  id: string;
  bookingCode: string;
  visitorName: string;
  visitorEmail: string;
  siteName: string;
  city: string;
  quantity: number;
  amount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
};

const statusStyles: Record<string, string> = {
  CONFIRMED: "bg-green-500/10 text-green-600 border-green-500/20",
  PENDING: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  CANCELLED: "bg-red-500/10 text-red-600 border-red-500/20",
  COMPLETED: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  EXPIRED: "bg-gray-500/10 text-gray-600 border-gray-500/20",
  PAID: "bg-green-500/10 text-green-600 border-green-500/20",
  FAILED: "bg-red-500/10 text-red-600 border-red-500/20",
  REFUNDED: "bg-purple-500/10 text-purple-600 border-purple-500/20",
};

function normalizeSearchText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase();
}

export default function RecentBookingsPage() {
  const [bookings, setBookings] = useState<RecentBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  async function fetchBookings() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/bookings/recent");

      if (!response.ok) {
        throw new Error("Unable to load booking records.");
      }

      const data = await response.json();
      setBookings(data.bookings ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading bookings."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchBookings();
  }, []);

  // Search and status filtering
  const searchValue = normalizeSearchText(search);

  const filteredBookings = bookings.filter((booking) => {
    const searchableText = [
      booking.bookingCode,
      booking.visitorName,
      booking.visitorEmail,
      booking.siteName,
      booking.city,
      booking.status,
      booking.paymentStatus,
    ]
      .map(normalizeSearchText)
      .join(" ");

    const matchesSearch =
      searchValue === "" || searchableText.includes(searchValue);

    const matchesStatus =
      statusFilter === "ALL" || booking.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  function formatDate(date: string) {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function getStatusStyle(status: string) {
    return (
      statusStyles[status] ??
      "bg-muted text-muted-foreground border-border"
    );
  }

  function clearSearch() {
    setSearch("");
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Page Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/10 p-3">
              <ClipboardList size={25} className="text-amber-600" />
            </div>

            <div>
              <h2 className="text-2xl font-bold">Recent Bookings</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                View and track visitor booking records across heritage sites.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={fetchBookings}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {/* Booking Summary */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Bookings</p>
          <h3 className="mt-2 text-2xl font-bold">
            {loading ? "..." : bookings.length}
          </h3>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Confirmed Bookings</p>
          <h3 className="mt-2 text-2xl font-bold text-green-600">
            {loading
              ? "..."
              : bookings.filter((b) => b.status === "CONFIRMED").length}
          </h3>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Pending Bookings</p>
          <h3 className="mt-2 text-2xl font-bold text-amber-600">
            {loading
              ? "..."
              : bookings.filter((b) => b.status === "PENDING").length}
          </h3>
        </div>
      </section>

      {/* Search and Filters */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking ID, visitor, email or heritage site..."
              aria-label="Search bookings"
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-10 text-sm outline-none focus:border-amber-500"
            />

            {search.length > 0 && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X size={17} />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-amber-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>

        {search.trim() !== "" && (
          <p className="mt-3 text-xs text-muted-foreground">
            Search results update automatically as you type.
            {` Found ${filteredBookings.length} matching booking(s).`}
          </p>
        )}
      </section>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>

          <button
            onClick={fetchBookings}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Bookings Table */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <h3 className="font-bold">Booking Records</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading
              ? "Loading booking records..."
              : `Showing ${filteredBookings.length} of ${bookings.length} bookings`}
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            <RefreshCw
              size={24}
              className="mx-auto mb-3 animate-spin"
            />
            Loading bookings...
          </div>
        ) : error ? null : filteredBookings.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList
              size={35}
              className="mx-auto mb-3 text-muted-foreground"
            />
            <p className="font-semibold">No bookings found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-4">Booking</th>
                  <th className="px-5 py-4">Visitor</th>
                  <th className="px-5 py-4">Heritage Site</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Visitors</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Booking Status</th>
                  <th className="px-5 py-4">Payment</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredBookings.map((booking) => (
                  <tr
                    key={booking.id}
                    className="transition hover:bg-muted/30"
                  >
                    <td className="px-5 py-4 font-semibold">
                      {booking.bookingCode}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium">
                        {booking.visitorName}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {booking.visitorEmail}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="flex items-center gap-1 font-medium">
                        <MapPin size={14} className="text-amber-500" />
                        {booking.siteName}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {booking.city}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-muted-foreground">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={14} />
                        {formatDate(booking.createdAt)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="flex items-center gap-2">
                        <Users size={15} />
                        {booking.quantity}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-semibold">
                      <span className="flex items-center gap-1">
                        <IndianRupee size={14} />
                        {booking.amount.toLocaleString("en-IN")}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(
                          booking.status
                        )}`}
                      >
                        {booking.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(
                          booking.paymentStatus
                        )}`}
                      >
                        {booking.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
