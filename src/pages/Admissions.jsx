
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, GraduationCap } from "lucide-react";

import { PageHeader, Badge } from "../components/ui.jsx";
import DataTable from "../components/DataTable.jsx";
import { SectionLoading } from "../components/Loading";

import { getAdminAdmissionsSummary } from "../lib/api";


export default function Admissions() {
  const {
    data: admissions = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-admissions-summary"],

    queryFn: async () => {
      const response = await getAdminAdmissionsSummary();

      const admissionData =
        response?.data?.items ??
        response?.data ??
        response ??
        [];

      if (Array.isArray(admissionData)) {
        return admissionData;
      }

      if (Array.isArray(admissionData?.items)) {
        return admissionData.items;
      }

      throw new Error(
        "The admissions summary response has an unexpected format."
      );
    },

    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });


  const columns = [
    {
      key: "programme",
      label: "Programme",
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">
            {row.programme ?? "—"}
          </p>

          <p className="mt-1 font-mono text-xs text-gray-400">
            {row.code ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "total_applications",
      label: "Applications",
      render: (row) => row.total_applications ?? 0,
    },
    {
      key: "submitted",
      label: "Submitted",
      render: (row) => row.submitted ?? 0,
    },
    {
      key: "under_review",
      label: "Under review",
      render: (row) => row.under_review ?? 0,
    },
    {
      key: "offered",
      label: "Offered",
      render: (row) => (
        <Badge>{row.offered ?? 0}</Badge>
      ),
    },
    {
      key: "accepted",
      label: "Accepted",
      render: (row) => (
        <Badge>{row.accepted ?? 0}</Badge>
      ),
    },
    {
      key: "rejected",
      label: "Rejected",
      align: "right",
      render: (row) => (
        <Badge>{row.rejected ?? 0}</Badge>
      ),
    },
  ];


  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admissions pipeline"
        title="Admissions"
        description="Monitor application outcomes and admission decisions across programmes."
      />

      {isFetching && !isLoading && (
        <div className="flex items-center justify-end gap-2 text-xs text-gray-500">
          <RefreshCw size={13} className="animate-spin" />
          Updating admissions...
        </div>
      )}

      {isLoading ? (
        <SectionLoading text="Loading admissions summary..." />
      ) : error ? (
        <div className="rounded-xl border border-red-100 bg-red-50 p-6">
          <div className="flex items-start gap-3">
            <GraduationCap
              size={22}
              className="mt-1 text-red-600"
            />

            <div className="flex-1">
              <h3 className="font-semibold text-red-800">
                Unable to load admissions
              </h3>

              <p className="mt-1 text-sm text-red-700">
                {error.message ||
                  "A network error occurred while retrieving admissions data."}
              </p>

              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={admissions}
          rowKey="programme"
          emptyLabel="No admissions summary available"
        />
      )}
    </div>
  );
}
