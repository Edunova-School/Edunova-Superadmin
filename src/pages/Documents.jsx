
import { useState } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowLeft,
  FileText,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

import {
  PageHeader,
} from "../components/ui.jsx";

import DataTable from "../components/DataTable.jsx";
import { SectionLoading } from "../components/Loading";

import {
  getAdminDocuments,
  reviewAdminDocument,
} from "../lib/api";


function formatDocumentType(type) {
  const labels = {
    jamb_result: "JAMB Result",
    birth_certificate: "Birth Certificate",
    passport: "Passport Photograph",
    olevel_result: "O'Level Result",
  };

  if (!type) return "Unknown document";

  return labels[type] ?? type.replaceAll("_", " ");
}


function formatDocumentStatus(status) {
  const labels = {
    NOT_REVIEWED: "Not reviewed",
    ACCEPTED: "Accepted",
    REJECTED: "Rejected",
  };

  return labels[status] ?? status ?? "Unknown";
}


function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString();
}


function StatusBadge({ status }) {
  const styles = {
    NOT_REVIEWED: "bg-amber-50 text-amber-700 border-amber-100",
    ACCEPTED: "bg-emerald-50 text-emerald-700 border-emerald-100",
    REJECTED: "bg-red-50 text-red-700 border-red-100",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${
        styles[status] ?? "bg-gray-50 text-gray-600 border-gray-100"
      }`}
    >
      {formatDocumentStatus(status)}
    </span>
  );
}


export default function Documents() {
  const queryClient = useQueryClient();

  const [selectedApplication, setSelectedApplication] = useState(null);
  const [reviewAction, setReviewAction] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewError, setReviewError] = useState("");


  // Fetch documents
  const {
    data: documents = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-documents"],

    queryFn: async () => {
      const response = await getAdminDocuments();

      const documentData =
        response?.data?.items ??
        response?.data?.documents ??
        response?.data ??
        response ??
        [];

      if (!Array.isArray(documentData)) {
        throw new Error("The documents response has an unexpected format.");
      }

      const grouped = {};

      documentData.forEach((item) => {
        const key = item.application_number ?? item.application_id ?? "unknown";

        if (!grouped[key]) {
          grouped[key] = {
            applicationNumber: item.application_number ?? "-",
            applicant: item.applicant_name ?? "-",
            documents: [],
          };
        }

        grouped[key].documents.push({
          id: item.id,
          type: item.document_type ?? "-",
          status:
            item.review_status ??
            item.system_status ??
            "NOT_REVIEWED",
          uploaded: formatDate(item.created_at),
          fileUrl: item.file_url ?? null,
        });
      });

      return Object.values(grouped);
    },

    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });


  // Review document
  const reviewMutation = useMutation({
    mutationFn: ({ documentId, status, note }) =>
      reviewAdminDocument(documentId, status, note),

    onSuccess: async (_, variables) => {
      const { documentId, status, note } = variables;

      // Update the currently selected application's documents immediately.
      setSelectedApplication((current) => {
        if (!current) return current;

        return {
          ...current,
          documents: current.documents.map((document) =>
            document.id === documentId
              ? {
                  ...document,
                  status,
                  reviewNote: note ?? document.reviewNote,
                }
              : document
          ),
        };
      });

      // Refresh the cached documents from the backend.
      await queryClient.invalidateQueries({
        queryKey: ["admin-documents"],
      });

      setReviewError("");
    },

    onError: (error) => {
      setReviewError(
        error?.message || "Unable to review this document. Please try again."
      );
    },
  });


  async function handleDocumentReview() {
    if (!reviewAction) return;

    setReviewError("");

    try {
      await reviewMutation.mutateAsync({
        documentId: reviewAction.documentId,
        status: reviewAction.status,
        note:
          reviewAction.status === "REJECTED"
            ? reviewNote.trim()
            : undefined,
      });

      setReviewAction(null);
      setReviewNote("");
    } catch {
      // The mutation error is displayed inside the review dialog.
    }
  }


  const columns = [
    {
      key: "applicant",
      label: "Applicant",
      render: (row) => (
        <span className="font-medium text-gray-900">
          {row.applicant}
        </span>
      ),
    },
    {
      key: "applicationNumber",
      label: "Application",
      render: (row) => (
        <span className="font-mono text-xs text-gray-500">
          {row.applicationNumber}
        </span>
      ),
    },
    {
      key: "documents",
      label: "Documents",
      render: (row) => (
        <span className="font-medium text-gray-900">
          {row.documents.length}
        </span>
      ),
    },
    {
      key: "review",
      label: "Review progress",
      render: (row) => {
        const reviewed = row.documents.filter(
          (doc) => doc.status !== "NOT_REVIEWED"
        ).length;

        return (
          <span className="text-sm text-gray-600">
            {reviewed}/{row.documents.length} reviewed
          </span>
        );
      },
    },
    {
      key: "action",
      label: "",
      align: "right",
      render: () => (
        <span className="text-sm font-medium text-red-700">
          View documents →
        </span>
      ),
    },
  ];


  const documentColumns = [
    {
      key: "type",
      label: "Document",
      render: (row) => (
        <span className="font-medium text-gray-900">
          {formatDocumentType(row.type)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "uploaded",
      label: "Uploaded",
    },
    {
      key: "action",
      label: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          {row.fileUrl && (
            <a
              href={row.fileUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
            >
              View <ExternalLink size={13} />
            </a>
          )}

          {row.status === "NOT_REVIEWED" && (
            <>
              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={(event) => {
                  event.stopPropagation();
                  setReviewError("");
                  setReviewAction({
                    documentId: row.id,
                    status: "ACCEPTED",
                  });
                }}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Accept
              </button>

              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={(event) => {
                  event.stopPropagation();
                  setReviewError("");
                  setReviewNote("");
                  setReviewAction({
                    documentId: row.id,
                    status: "REJECTED",
                  });
                }}
                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reject
              </button>
            </>
          )}
        </div>
      ),
    },
  ];


  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admissions pipeline"
        title="Documents"
        description="Review and verify supporting documents uploaded by applicants."
      />

      {isFetching && !isLoading && (
        <div className="flex items-center justify-end gap-2 text-xs text-gray-500">
          <RefreshCw size={13} className="animate-spin" />
          Updating documents...
        </div>
      )}

      {isLoading ? (
        <SectionLoading text="Loading applicant documents..." />
      ) : error ? (
        <div className="rounded-xl border border-red-100 bg-red-50 p-6">
          <div className="flex items-start gap-3">
            <FileText className="mt-1 text-red-600" size={22} />

            <div className="flex-1">
              <h3 className="font-semibold text-red-800">
                Unable to load documents
              </h3>

              <p className="mt-1 text-sm text-red-700">
                {error.message ||
                  "A network error occurred while retrieving documents."}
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
      ) : selectedApplication ? (
        <div className="space-y-5">
          <div>
            <button
              type="button"
              onClick={() => {
                setSelectedApplication(null);
                setReviewError("");
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-red-700"
            >
              <ArrowLeft size={16} />
              Back to applicants
            </button>

            <div className="mt-5 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                Applicant
              </p>

              <h2 className="mt-1 text-xl font-semibold text-gray-900">
                {selectedApplication.applicant}
              </h2>

              <p className="mt-1 font-mono text-sm text-gray-500">
                {selectedApplication.applicationNumber}
              </p>

              <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                <span>
                  {selectedApplication.documents.length} document(s)
                </span>

                <span>
                  {
                    selectedApplication.documents.filter(
                      (doc) => doc.status === "ACCEPTED"
                    ).length
                  } accepted
                </span>

                <span>
                  {
                    selectedApplication.documents.filter(
                      (doc) => doc.status === "NOT_REVIEWED"
                    ).length
                  } awaiting review
                </span>
              </div>
            </div>
          </div>

          <DataTable
            columns={documentColumns}
            rows={selectedApplication.documents}
            rowKey="id"
            emptyLabel="No documents uploaded for this application"
          />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={documents}
          rowKey="applicationNumber"
          onRowClick={(row) => setSelectedApplication(row)}
          emptyLabel="No applicant documents available"
        />
      )}


      {/* Review confirmation dialog */}
      {reviewAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
          onClick={() => {
            if (!reviewMutation.isPending) {
              setReviewAction(null);
              setReviewError("");
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${
                reviewAction.status === "ACCEPTED"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-red-50 text-red-600"
              }`}
            >
              <FileText size={21} />
            </div>

            <h3 className="text-lg font-semibold text-gray-900">
              {reviewAction.status === "ACCEPTED"
                ? "Accept document?"
                : "Reject document?"}
            </h3>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              {reviewAction.status === "ACCEPTED"
                ? "This will mark the document as accepted and complete its review."
                : "Please provide a reason for rejecting this document."}
            </p>

            {reviewAction.status === "REJECTED" && (
              <textarea
                value={reviewNote}
                onChange={(event) => setReviewNote(event.target.value)}
                placeholder="Enter rejection reason..."
                rows={4}
                disabled={reviewMutation.isPending}
                className="mt-4 w-full resize-none rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100 disabled:bg-gray-50"
              />
            )}

            {reviewError && (
              <div className="mt-4 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
                {reviewError}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={() => {
                  setReviewAction(null);
                  setReviewError("");
                }}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  reviewMutation.isPending ||
                  (reviewAction.status === "REJECTED" && !reviewNote.trim())
                }
                onClick={handleDocumentReview}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  reviewAction.status === "ACCEPTED"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {reviewMutation.isPending && (
                  <RefreshCw size={14} className="animate-spin" />
                )}

                {reviewMutation.isPending
                  ? "Submitting..."
                  : reviewAction.status === "ACCEPTED"
                    ? "Confirm acceptance"
                    : "Reject document"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
