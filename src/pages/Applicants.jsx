
import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  RefreshCw,
  Users,
  Filter,
} from "lucide-react";

import { PageHeader, Badge } from "../components/ui.jsx";
import DataTable from "../components/DataTable.jsx";
import { useQuery } from "@tanstack/react-query";
import { getAdminApplicants } from "../lib/api";
import { SectionLoading } from "../components/Loading";
import { useApiLoading } from "../hooks/useApiLoading";

const PAGE_SIZE = 10;
const LOADING_KEY = "/admin/applicants/";

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusVariant = (status) => {
  const value = String(status || "").toUpperCase();

  if (["OFFERED", "ACCEPTED"].includes(value)) return "success";
  if (value === "REJECTED") return "danger";
  if (["UNDER_REVIEW", "IN_REVIEW"].includes(value)) return "warning";

  return "default";
};

export default function Applicants() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [facultyFilter, setFacultyFilter] = useState("ALL");
  const [programmeFilter, setProgrammeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("updated");
  const [currentPage, setCurrentPage] = useState(1);

  // This is a FUNCTION, so it must be called with the endpoint key.
  const { isLoading: isRequestLoading } = useApiLoading();

  const {
    data: applicants = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-applicants"],

    queryFn: async () => {
      const firstResponse = await getAdminApplicants({
        page: 1,
        per_page: 100,
      });

      const firstPage =
        firstResponse?.data?.items ??
        firstResponse?.data ??
        [];

      const totalPages =
        firstResponse?.data?.pagination?.pages ?? 1;

      if (!Array.isArray(firstPage)) {
        throw new Error("The applicants response has an unexpected format.");
      }

      let allApplicants = [...firstPage];

      if (totalPages > 1) {
        const remainingPages = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, index) =>
            getAdminApplicants({
              page: index + 2,
              per_page: 100,
            })
          )
        );

        remainingPages.forEach((response) => {
          const items =
            response?.data?.items ??
            response?.data ??
            [];

          if (!Array.isArray(items)) {
            throw new Error("Unable to read one of the applicant pages.");
          }

          allApplicants.push(...items);
        });
      }

      return allApplicants
        .filter(
          (item) =>
            String(item.application_status ?? "").toUpperCase() !== "DRAFT"
        )
        .map((item) => ({
          id: item.application_number ?? "-",
          name:
            `${item.first_name ?? ""} ${item.last_name ?? ""}`.trim() || "-",
          email: item.email ?? "-",
          programme: item.programme ?? "-",
          faculty: item.faculty ?? "-",
          stage: item.application_status ?? "-",
          updated: item.updated_at ?? null,
          raw: item,
        }));
    },

    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  // Track the actual API request using the endpoint's loading key.
  const apiLoading = isRequestLoading(LOADING_KEY);

  // Initial loading only. Cached records remain visible during background refetches.
  const showLoading = isLoading || apiLoading;

  const faculties = useMemo(
    () =>
      [...new Set(
        applicants
          .map((item) => item.faculty)
          .filter((value) => value && value !== "-")
      )].sort(),
    [applicants]
  );

  const programmes = useMemo(
    () =>
      [...new Set(
        applicants
          .map((item) => item.programme)
          .filter((value) => value && value !== "-")
      )].sort(),
    [applicants]
  );

  const filteredApplicants = useMemo(() => {
    const term = search.trim().toLowerCase();

    let result = applicants.filter((applicant) => {
      const matchesSearch =
        !term ||
        applicant.name.toLowerCase().includes(term) ||
        applicant.email.toLowerCase().includes(term) ||
        applicant.id.toLowerCase().includes(term) ||
        applicant.programme.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" ||
        String(applicant.stage).toUpperCase() === statusFilter;

      const matchesFaculty =
        facultyFilter === "ALL" ||
        applicant.faculty === facultyFilter;

      const matchesProgramme =
        programmeFilter === "ALL" ||
        applicant.programme === programmeFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesFaculty &&
        matchesProgramme
      );
    });

    result = [...result].sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }

      if (sortBy === "applicant") {
        return a.id.localeCompare(b.id);
      }

      return (
        new Date(b.updated || 0).getTime() -
        new Date(a.updated || 0).getTime()
      );
    });

    return result;
  }, [
    applicants,
    search,
    statusFilter,
    facultyFilter,
    programmeFilter,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplicants.length / PAGE_SIZE)
  );

  const paginatedApplicants = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredApplicants.slice(start, start + PAGE_SIZE);
  }, [filteredApplicants, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, facultyFilter, programmeFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setFacultyFilter("ALL");
    setProgrammeFilter("ALL");
    setCurrentPage(1);
  };

  const handleExport = () => {
    if (!filteredApplicants.length) return;

    const headers = [
      "Application Number",
      "Applicant Name",
      "Email",
      "Programme",
      "Faculty",
      "Application Status",
      "Last Updated",
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredApplicants.map((item) => [
      item.id,
      item.name,
      item.email,
      item.programme,
      item.faculty,
      item.stage,
      formatDate(item.updated),
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "edunova-applicants.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const cycleSort = () => {
    setSortBy((current) =>
      current === "updated"
        ? "name"
        : current === "name"
          ? "applicant"
          : "updated"
    );
  };

  const columns = [
    {
      key: "id",
      label: "APPLICATION NO.",
      render: (row) => (
        <span className="font-semibold text-gray-900">{row.id}</span>
      ),
    },
    {
      key: "name",
      label: "APPLICANT",
      render: (row) => (
        <div className="min-w-[170px]">
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="mt-0.5 text-xs text-gray-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: "programme",
      label: "PROGRAMME",
      render: (row) => (
        <span className="text-gray-700">{row.programme}</span>
      ),
    },
    {
      key: "faculty",
      label: "FACULTY",
      render: (row) => (
        <span className="text-gray-700">{row.faculty}</span>
      ),
    },
    {
      key: "stage",
      label: "STATUS",
      render: (row) => (
        <Badge variant={getStatusVariant(row.stage)}>
          {String(row.stage).replaceAll("_", " ")}
        </Badge>
      ),
    },
    {
      key: "updated",
      label: "LAST UPDATED",
      render: (row) => (
        <span className="whitespace-nowrap text-sm text-gray-500">
          {formatDate(row.updated)}
        </span>
      ),
    },
  ];

  const hasActiveFilters =
    search.trim() ||
    statusFilter !== "ALL" ||
    facultyFilter !== "ALL" ||
    programmeFilter !== "ALL";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applicants"
        description="View, search and manage submitted applications."
      />

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Applicants
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {applicants.length.toLocaleString()}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <Users size={21} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Matching Results
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {filteredApplicants.length.toLocaleString()}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
              <Filter size={21} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, application number or programme..."
                className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-100"
              />
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={!filteredApplicants.length}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={17} />
              Export CSV
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700"
            >
              <option value="ALL">All statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="OFFERED">Offered</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700"
            >
              <option value="ALL">All faculties</option>
              {faculties.map((faculty) => (
                <option key={faculty} value={faculty}>
                  {faculty}
                </option>
              ))}
            </select>

            <select
              value={programmeFilter}
              onChange={(e) => setProgrammeFilter(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700"
            >
              <option value="ALL">All programmes</option>
              {programmes.map((programme) => (
                <option key={programme} value={programme}>
                  {programme}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={cycleSort}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <ArrowUpDown size={16} />
              Sort:{" "}
              {sortBy === "updated"
                ? "Recently updated"
                : sortBy === "name"
                  ? "Applicant name"
                  : "Application number"}
            </button>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-medium text-red-700 hover:text-red-800"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Applicant records */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              Applicant Records
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {filteredApplicants.length.toLocaleString()} applicants found
            </p>
          </div>

          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
              <RefreshCw size={13} className="animate-spin" />
              Updating records...
            </span>
          )}
        </div>

        {showLoading ? (
          <SectionLoading
            text="Loading applicants..."
            className="py-10"
          />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
              <RefreshCw size={21} />
            </div>

            <h3 className="font-semibold text-gray-900">
              Unable to load applicants
            </h3>

            <p className="mt-2 max-w-md text-sm text-gray-500">
              {error?.message ||
                "Something went wrong while retrieving applicant records. Please check your connection and try again."}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-800"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        ) : applicants.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <Users size={25} />
            </div>
            <h3 className="font-semibold text-gray-900">
              No applicants yet
            </h3>
            <p className="mt-2 max-w-md text-sm text-gray-500">
              There are currently no submitted applications to display.
              Applicants will appear here when applications are submitted.
            </p>
          </div>
        ) : filteredApplicants.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <Search size={24} />
            </div>
            <h3 className="font-semibold text-gray-900">
              No matching applicants
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Try changing your search term or adjusting the filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 text-sm font-semibold text-red-700 hover:text-red-800"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <DataTable
  columns={columns}
  rows={paginatedApplicants}
  rowKey="id"
/>
            </div>

            <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                Showing{" "}
                <span className="font-medium text-gray-900">
                  {(currentPage - 1) * PAGE_SIZE + 1}
                </span>
                {" "}to{" "}
                <span className="font-medium text-gray-900">
                  {Math.min(
                    currentPage * PAGE_SIZE,
                    filteredApplicants.length
                  )}
                </span>
                {" "}of{" "}
                <span className="font-medium text-gray-900">
                  {filteredApplicants.length}
                </span>
                {" "}applicants
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <span className="px-2 text-sm text-gray-600">
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                  disabled={currentPage === totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
