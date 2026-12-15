
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw,
  FileText,
  ClipboardList,
} from "lucide-react";

import { PageHeader, Badge } from "../components/ui.jsx";
import DataTable from "../components/DataTable.jsx";
import { SectionLoading } from "../components/Loading";

import {
  getAdminApplications,
  getAdminApplicationDetails,
} from "../lib/api";

const getStatusVariant = (status) => {
  const value = String(status || "").toUpperCase();

  if (["ACCEPTED", "OFFERED"].includes(value)) return "success";
  if (value === "REJECTED") return "danger";
  if (["UNDER_REVIEW", "IN_REVIEW"].includes(value)) return "warning";

  return "default";
};

export default function Applications() {
  const navigate = useNavigate();

  const {
    data: applications = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-applications", "submitted-pipeline"],

    queryFn: async () => {
      const response = await getAdminApplications();

      const applicationList =
        response?.data?.items ??
        response?.data ??
        [];

      if (!Array.isArray(applicationList)) {
        throw new Error(
          "The applications response has an unexpected format."
        );
      }

      const submittedApplications = applicationList.filter(
        (application) =>
          String(application.application_status ?? application.status ?? "")
            .toUpperCase() !== "DRAFT"
      );

      const enrichedApplications = await Promise.all(
        submittedApplications.map(async (application) => {
          try {
            const detailsResponse =
              await getAdminApplicationDetails(application.id);

            const details =
              detailsResponse?.data?.data ??
              detailsResponse?.data ??
              detailsResponse ??
              {};

            return {
              ...application,
              ...details,
            };
          } catch (detailsError) {
            console.error(
              `Failed to load application ${application.id}:`,
              detailsError
            );

            return application;
          }
        })
      );

      return enrichedApplications;
    },

    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  const columns = [
    {
      key: "application_number",
      label: "APPLICATION ID",
      render: (row) => (
        <span className="font-mono text-xs font-medium text-gray-600">
          {row.application_number ?? "—"}
        </span>
      ),
    },
    {
      key: "applicant",
      label: "APPLICANT",
      render: (row) => {
        const firstName =
          row.applicant?.first_name ?? row.first_name ?? "";

        const lastName =
          row.applicant?.last_name ?? row.last_name ?? "";

        const fullName = `${firstName} ${lastName}`.trim();

        return (
          <div className="min-w-[160px]">
            <p className="font-medium text-gray-900">
              {fullName || "—"}
            </p>
            <p className="mt-0.5 text-xs text-gray-500">
              {row.applicant?.email ?? row.email ?? ""}
            </p>
          </div>
        );
      },
    },
    {
      key: "programme",
      label: "PROGRAMME",
      render: (row) => (
        <span className="text-gray-700">
          {row.programme?.name ??
            row.programme ??
            "—"}
        </span>
      ),
    },
    {
      key: "status",
      label: "STATUS",
      render: (row) => {
        const status =
          row.status ?? row.application_status ?? "UNKNOWN";

        return (
          <Badge variant={getStatusVariant(status)}>
            {String(status).replaceAll("_", " ")}
          </Badge>
        );
      },
    },
    {
      key: "submitted_at",
      label: "SUBMITTED",
      align: "right",
      render: (row) =>
        row.submitted_at
          ? new Date(row.submitted_at).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "—",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admissions pipeline"
        title="Applications"
        description="Full applications submitted for review, with their current status across the pipeline."
      />

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Submitted Applications
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {applications.length.toLocaleString()}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <FileText size={21} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Awaiting Review
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {applications.filter((application) =>
                  ["SUBMITTED", "UNDER_REVIEW"].includes(
                    String(
                      application.status ??
                      application.application_status ??
                      ""
                    ).toUpperCase()
                  )
                ).length.toLocaleString()}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
              <ClipboardList size={21} />
            </div>
          </div>
        </div>
      </div>

      {/* Applications table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              Application Records
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {applications.length.toLocaleString()} submitted applications
            </p>
          </div>

          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
              <RefreshCw size={13} className="animate-spin" />
              Updating records...
            </span>
          )}
        </div>

        {isLoading ? (
          <SectionLoading
            text="Loading applications..."
            className="py-10"
          />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
              <RefreshCw size={21} />
            </div>

            <h3 className="font-semibold text-gray-900">
              Unable to load applications
            </h3>

            <p className="mt-2 max-w-md text-sm text-gray-500">
              {error?.message ||
                "Something went wrong while retrieving applications. Please check your connection and try again."}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-800"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={applications}
            rowKey="id"
            emptyLabel="No submitted applications yet"
            onRowClick={(application) => {
              navigate(`/applications/${application.id}`);
            }}
          />
        )}
      </div>
    </div>
  );
}
