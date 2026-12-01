
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  MapPin,
  Users,
  Ticket,
  AlertCircle,
  Landmark,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type TicketCategory = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  isActive: boolean;
};

type HeritageSite = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  coverImage: string | null;
  maxCapacity: number;
  openingTime: string;
  closingTime: string;
  isActive: boolean;
  ticketCategories: TicketCategory[];
};

type SitesResponse = {
  sites: HeritageSite[];
};

const ticketLabels: Record<string, string> = {
  "indian adult": "Adult",
  "indian child": "Child",
  "foreign tourist": "International",
};

function getTicketPrice(
  categories: TicketCategory[],
  label: string
) {
  const category = categories.find(
    (ticket) =>
      ticket.name.trim().toLowerCase() ===
      label.toLowerCase()
  );

  return category ?? null;
}

function formatPrice(ticket: TicketCategory | null) {
  if (!ticket) return "Not configured";

  const amount = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(ticket.price);

  return ticket.currency === "INR"
    ? `₹${amount}`
    : `${ticket.currency} ${amount}`;
}

export default function HeritageSitesPage() {
  const [sites, setSites] = useState<HeritageSite[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedSite, setExpandedSite] = useState<string | null>(null);

  const fetchSites = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/sites", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to fetch heritage sites."
        );
      }

      setSites(result.sites ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSites();
  }, [fetchSites]);

  const filteredSites = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return sites;

    return sites.filter((site) =>
      [
        site.name,
        site.city,
        site.state,
        site.category,
        site.address,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [sites, search]);

  const activeTicketCount = sites.reduce(
    (total, site) =>
      total +
      site.ticketCategories.filter((ticket) => ticket.isActive).length,
    0
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-500">
            Heritage Management
          </p>

          <h1 className="text-3xl font-bold">
            Heritage Sites
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            View heritage destinations, occupancy limits and ticket prices.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSites}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:border-amber-400 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Active Heritage Sites
            </p>
            <Landmark className="text-amber-500" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {loading ? "—" : sites.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Total Capacity
            </p>
            <Users className="text-amber-500" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {loading
              ? "—"
              : sites
                  .reduce((total, site) => total + site.maxCapacity, 0)
                  .toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Active Ticket Categories
            </p>
            <Ticket className="text-amber-500" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {loading ? "—" : activeTicketCount}
          </p>
        </div>
      </div>

      <div className="relative">
        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by site name, city, state or category..."
          className="w-full rounded-xl border border-border bg-card py-3 pl-11 pr-4 text-sm outline-none transition focus:border-amber-400"
        />
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load heritage sites</p>
            <p className="mt-1">{error}</p>
            <button
              type="button"
              onClick={fetchSites}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-col justify-between gap-2 border-b border-border p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold">
              All Heritage Sites
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {loading
                ? "Loading sites..."
                : `${filteredSites.length} of ${sites.length} sites`}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Loading heritage sites...
          </div>
        ) : !error && filteredSites.length === 0 ? (
          <div className="p-12 text-center">
            <Landmark
              size={32}
              className="mx-auto mb-3 text-muted-foreground"
            />
            <p className="font-semibold">No heritage sites found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try changing your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-4 font-semibold">Heritage Site</th>
                  <th className="px-4 py-4 font-semibold">Location</th>
                  <th className="px-4 py-4 text-center font-semibold">
                    Max Occupancy
                  </th>
                  <th className="px-4 py-4 font-semibold">Adult</th>
                  <th className="px-4 py-4 font-semibold">Child</th>
                  <th className="px-4 py-4 font-semibold">
                    International
                  </th>
                  <th className="px-4 py-4 text-center font-semibold">
                    Status
                  </th>
                  <th className="px-5 py-4 text-center font-semibold">
                    Details
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredSites.map((site) => {
                  const adult = getTicketPrice(
                    site.ticketCategories,
                    "Indian Adult"
                  );

                  const child = getTicketPrice(
                    site.ticketCategories,
                    "Indian Child"
                  );

                  const international = getTicketPrice(
                    site.ticketCategories,
                    "Foreign Tourist"
                  );

                  const isExpanded = expandedSite === site.id;

                  return (
                    <>
                      <tr
                        key={site.id}
                        className="transition hover:bg-muted/30"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {site.coverImage ? (
                              <img
                                src={site.coverImage}
                                alt={site.name}
                                className="h-12 w-14 rounded-lg border border-border object-cover"
                              />
                            ) : (
                              <div className="flex h-12 w-14 items-center justify-center rounded-lg bg-muted">
                                <Landmark
                                  size={20}
                                  className="text-muted-foreground"
                                />
                              </div>
                            )}

                            <div>
                              <p className="font-semibold">{site.name}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {site.category.replace(/_/g, " ")}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <MapPin
                              size={15}
                              className="shrink-0 text-amber-500"
                            />
                            <div>
                              <p>{site.city}</p>
                              <p className="text-xs text-muted-foreground">
                                {site.state}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-center font-semibold tabular-nums">
                          {site.maxCapacity.toLocaleString("en-IN")}
                        </td>

                        <td className="px-4 py-4 font-semibold">
                          {formatPrice(adult)}
                        </td>

                        <td className="px-4 py-4 font-semibold">
                          {formatPrice(child)}
                        </td>

                        <td className="px-4 py-4 font-semibold">
                          {formatPrice(international)}
                        </td>

                        <td className="px-4 py-4 text-center">
                          <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-600">
                            Active
                          </span>
                        </td>

                        <td className="px-5 py-4 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSite(
                                isExpanded ? null : site.id
                              )
                            }
                            aria-label={
                              isExpanded
                                ? "Hide site details"
                                : "Show site details"
                            }
                            className="rounded-lg p-2 transition hover:bg-muted"
                          >
                            {isExpanded ? (
                              <ChevronUp size={18} />
                            ) : (
                              <ChevronDown size={18} />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr key={`${site.id}-details`}>
                          <td
                            colSpan={8}
                            className="bg-muted/20 px-6 py-5"
                          >
                            <div className="grid gap-5 md:grid-cols-2">
                              <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  Site Information
                                </p>
                                <p className="font-semibold">{site.name}</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {site.address}, {site.city}, {site.state},{" "}
                                  {site.country}
                                </p>
                                <p className="mt-3 text-sm text-muted-foreground">
                                  {site.description}
                                </p>
                              </div>

                              <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  Visiting Hours
                                </p>
                                <p className="text-sm">
                                  {site.openingTime} – {site.closingTime}
                                </p>

                                <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  Ticket Categories
                                </p>

                                <div className="space-y-2">
                                  {site.ticketCategories.length > 0 ? (
                                    site.ticketCategories.map((ticket) => (
                                      <div
                                        key={ticket.id}
                                        className="flex items-center justify-between gap-3 text-sm"
                                      >
                                        <span>{ticket.name}</span>
                                        <span className="font-semibold">
                                          {formatPrice(ticket)}
                                        </span>
                                      </div>
                                    ))
                                  ) : (
                                    <p className="text-sm text-muted-foreground">
                                      No active ticket categories configured.
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
