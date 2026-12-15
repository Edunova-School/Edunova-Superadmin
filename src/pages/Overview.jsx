
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Users,
  ClipboardList,
  GraduationCap,
  Wallet,
  ArrowRight,
  Activity,
  RefreshCw,
  Inbox,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

import {
  PageHeader,
  SectionCard,
  StatCard,
  Badge,
} from "../components/ui.jsx";

import {
  SectionLoading,
} from "../components/Loading";

import { useApiLoading } from "../hooks/useApiLoading";

import {
  getAdminDashboardSummary,
  getAdminApplications,
  getAcademicSessions,
  getApplicationWindow,
} from "../lib/api";

// Helpers
function getResponseData(response, fallback = null) {
  return response?.data ?? response ?? fallback;
}

function formatNumber(value) {
  const number = Number(value);

  return Number.isFinite(number)
    ? number.toLocaleString("en-NG")
    : "0";
}

function formatDate(value) {
  if (!value) return "Not configured";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not configured";
  }

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error) {
  return (
    error?.message ||
    "Something went wrong while loading this information."
  );
}

// Empty state
function EmptyState({
  title = "No data available",
  description = "There are currently no records to display.",
  icon: Icon = Inbox,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-5">
      <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <Icon size={25} className="text-gray-400" />
      </div>

      <h3 className="text-sm font-semibold text-gray-800">
        {title}
      </h3>

      <p className="text-xs text-gray-500 mt-1 max-w-sm leading-5">
        {description}
      </p>
    </div>
  );
}

// Error state
function ErrorState({ error, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50/70 p-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-red-100 flex items-center justify-center">
          <AlertCircle size={19} className="text-red-600" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-red-800">
            Unable to load information
          </h3>

          <p className="text-xs text-red-700 mt-1 leading-5">
            {getErrorMessage(error)}
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 mt-3 text-xs font-semibold text-red-700 hover:text-red-900"
          >
            <RefreshCw size={13} />
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Overview() {
  // Existing API loading system
  const { isLoading: isApiLoading } = useApiLoading();

  // Exact API request keys
  const summaryLoading = isApiLoading("/admin/dashboard/summary");

  const applicationsLoading = isApiLoading("/admin/applications/");

  const sessionLoading = isApiLoading("/superadmin/academic-sessions");

  // Dashboard summary
  const {
    data: summary,
    isError: summaryError,
    error: summaryErrorMessage,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ["admin-dashboard-summary"],
    queryFn: async () => {
      const response = await getAdminDashboardSummary();
      return getResponseData(response);
    },
    staleTime: 5 * 60 * 1000,
gcTime: 30 * 60 * 1000,
refetchOnWindowFocus: false,
refetchOnMount: true,
  });

  // Applications
  const {
    data: submittedApplications = [],
    isError: applicationsError,
    error: applicationsErrorMessage,
    refetch: refetchApplications,
  } = useQuery({
    queryKey: ["admin-applications", "submitted-pipeline"],
    queryFn: async () => {
      const response = await getAdminApplications();
      const applications = getResponseData(response, []);

      return Array.isArray(applications)
        ? applications.filter(
            (application) => application?.status !== "DRAFT"
          )
        : [];
    },
    staleTime: 5 * 60 * 1000,
gcTime: 30 * 60 * 1000,
refetchOnWindowFocus: false,
refetchOnMount: true,
  });

  // Academic sessions
  const {
    data: activeSession,
    isError: sessionError,
    error: sessionErrorMessage,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ["academic-sessions"],
    queryFn: async () => {
      const response = await getAcademicSessions();
      const sessions = getResponseData(response, []);

      if (!Array.isArray(sessions)) return null;

      return sessions.find((session) => session?.is_current) ?? null;
    },
    staleTime: 5 * 60 * 1000,
gcTime: 30 * 60 * 1000,
refetchOnWindowFocus: false,
refetchOnMount: true,
  });

  // Application window
  const windowLoading = activeSession?.id
    ? isApiLoading(
        `/superadmin/academic-sessions/${activeSession.id}/application-window`
      )
    : false;

  const {
    data: applicationWindow,
    isError: windowError,
    error: windowErrorMessage,
    refetch: refetchWindow,
  } = useQuery({
    queryKey: ["application-window", activeSession?.id],
    queryFn: async () => {
      const response = await getApplicationWindow(activeSession.id);
      return getResponseData(response);
    },
    enabled: !!activeSession?.id,
    staleTime: 5 * 60 * 1000,
gcTime: 30 * 60 * 1000,
refetchOnWindowFocus: false,
refetchOnMount: true,
  });

  // Derived values
  const applicantCount = new Set(
    submittedApplications
      .map((application) => application?.email)
      .filter(Boolean)
  ).size;

  const applicationCount = submittedApplications.length;

  const awaitingReview =
    summary?.applications?.awaiting_review ?? 0;

  const documentsNeedingReview =
    summary?.documents?.by_review_status?.NOT_REVIEWED ?? 0;

  const retryAll = () => {
    refetchSummary();
    refetchApplications();
    refetchSessions();

    if (activeSession?.id) {
      refetchWindow();
    }
  };

  const anyError =
    summaryError ||
    applicationsError ||
    sessionError ||
    windowError;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Platform overview"
        title="Good morning, Superadmin"
        description="Monitor applicants, applications, admissions and important platform information from one place."
      />

      {/* Global error notice */}
      {anyError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50/60 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={19}
              className="text-red-600 shrink-0 mt-0.5"
            />

            <div>
              <p className="text-sm font-semibold text-red-800">
                Some dashboard information could not be loaded.
              </p>

              <p className="text-xs text-red-700 mt-1">
                Check your connection and try again.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={retryAll}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <RefreshCw size={13} />
            Retry requests
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-900">
            Admissions overview
          </h2>

          <p className="text-xs text-gray-500 mt-1">
            Current application and review statistics.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryLoading || applicationsLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-gray-100 bg-white p-5"
              >
                <SectionLoading
                  text="Loading statistics..."
                  className="min-h-[100px]"
                />
              </div>
            ))
          ) : (
            <>
              <StatCard
                label="Applicants"
                value={applicationsError ? "—" : formatNumber(applicantCount)}
                icon={Users}
              />

              <StatCard
                label="Applications"
                value={applicationsError ? "—" : formatNumber(applicationCount)}
                icon={ClipboardList}
              />

              <StatCard
                label="Awaiting review"
                value={summaryError ? "—" : formatNumber(awaitingReview)}
                icon={GraduationCap}
              />

              <StatCard
                label="Documents needing review"
                value={summaryError ? "—" : formatNumber(documentsNeedingReview)}
                icon={Wallet}
              />
            </>
          )}
        </div>
      </section>

      {/* Academic session and system health */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_0.9fr] gap-6">
        {/* Academic session */}
        <section className="rounded-[24px] overflow-hidden relative bg-gradient-to-br from-navy-950 via-navy-800 to-navy-700 min-h-[280px]">
          <svg
            className="absolute -right-8 -top-8 opacity-[0.12]"
            width="220"
            height="220"
            viewBox="0 0 220 220"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="110" cy="110" r="108" stroke="#B8901F" />
            <circle cx="110" cy="110" r="86" stroke="#B8901F" />
            <circle cx="110" cy="110" r="64" stroke="#B8901F" />
          </svg>

          <div className="relative p-7 md:p-8 text-white h-full flex flex-col justify-between">
            {sessionLoading ? (
              <SectionLoading
                text="Loading academic session..."
                className="min-h-[220px]"
              />
            ) : sessionError ? (
              <div className="my-auto">
                <p className="text-xs text-white/50">
                  Active academic session
                </p>

                <h2 className="text-xl font-semibold mt-3">
                  Unable to load session
                </h2>

                <p className="text-sm text-white/60 mt-2">
                  {getErrorMessage(sessionErrorMessage)}
                </p>

                <button
                  type="button"
                  onClick={() => refetchSessions()}
                  className="inline-flex items-center gap-2 mt-4 text-sm text-gold"
                >
                  <RefreshCw size={14} />
                  Try again
                </button>
              </div>
            ) : activeSession ? (
              <>
                <div>
                  <p className="text-xs text-white/50">
                    Active academic session
                  </p>

                  <h2 className="font-serif font-semibold text-[1.7rem] mt-2">
                    {activeSession.name || "Unnamed session"}
                  </h2>

                  <div className="flex items-center gap-2 mt-3">
                    {windowLoading ? (
                      <span className="text-xs text-white/60">
                        Checking application window...
                      </span>
                    ) : windowError ? (
                      <Badge tone="warn">
                        Window unavailable
                      </Badge>
                    ) : (
                      <Badge tone={applicationWindow?.is_open ? "good" : "neutral"}>
                        Applications {applicationWindow?.is_open ? "OPEN" : "CLOSED"}
                      </Badge>
                    )}
                  </div>
                </div>

                {windowLoading ? (
                  <SectionLoading
                    text="Loading application window..."
                    className="min-h-[100px]"
                  />
                ) : windowError ? (
                  <div className="mt-6 pt-5 border-t border-white/10">
                    <p className="text-sm text-white/80">
                      {getErrorMessage(windowErrorMessage)}
                    </p>

                    <button
                      type="button"
                      onClick={() => refetchWindow()}
                      className="inline-flex items-center gap-2 mt-3 text-sm text-gold"
                    >
                      <RefreshCw size={13} />
                      Try again
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/10">
                    <div>
                      <p className="text-[11px] text-white/40">Opened</p>
                      <p className="text-sm mt-1">
                        {formatDate(applicationWindow?.application_start_date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-white/40">Deadline</p>
                      <p className="text-sm mt-1">
                        {formatDate(applicationWindow?.application_end_date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-white/40">Application fee</p>
                      <p className="text-sm mt-1">
                        {activeSession.fee != null
                          ? `₦${Number(activeSession.fee).toLocaleString("en-NG")}`
                          : "Not configured"}
                      </p>
                    </div>
                  </div>
                )}

                <Link
                  to="/system/academic-sessions"
                  className="inline-flex items-center gap-2 text-sm font-medium mt-6 text-gold hover:gap-3 transition-all w-fit"
                >
                  Manage academic sessions
                  <ArrowRight size={15} />
                </Link>
              </>
            ) : (
              <div className="my-auto">
                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-4">
                  <CalendarDays size={23} className="text-white/70" />
                </div>

                <p className="text-xs text-white/50">
                  Academic session
                </p>

                <h2 className="font-serif font-semibold text-xl mt-2">
                  No active session
                </h2>

                <p className="text-sm text-white/60 mt-2 max-w-sm">
                  No current academic session has been configured.
                </p>

                <Link
                  to="/system/academic-sessions"
                  className="inline-flex items-center gap-2 text-sm font-medium mt-5 text-gold"
                >
                  Manage academic sessions
                  <ArrowRight size={15} />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* System health - no mock data */}
        <SectionCard
          title="System health"
          description="Platform service availability and status."
          action={
            <Activity
              size={18}
              strokeWidth={1.6}
              className="text-black/30"
            />
          }
        >
          <EmptyState
            title="No system health data"
            description="System health information is not currently available from the backend."
            icon={Activity}
          />
        </SectionCard>
      </div>

      {/* Recent activity - no mock data */}
      <SectionCard
        title="Recent admin activity"
        description="The latest actions taken across the platform by admin accounts."
        action={
          <Link
            to="/administration/activity-logs"
            className="text-xs font-medium text-black/40 hover:text-black flex items-center gap-1"
          >
            View all
            <ArrowRight size={12} />
          </Link>
        }
        className="mt-6"
      >
        <EmptyState
          title="No recent activity"
          description="There are currently no activity records available to display."
          icon={Activity}
        />
      </SectionCard>
    </div>
  );
}
