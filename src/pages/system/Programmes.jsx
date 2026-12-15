
import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  MoreHorizontal,
  Search,
  Power,
  X,
  Loader2,
  RefreshCw,
  GraduationCap,
} from "lucide-react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  PageHeader,
  Button,
  Modal,
  Field,
  TextInput,
  Select,
  ActionMenu,
} from "../../components/ui.jsx";

import DataTable from "../../components/DataTable.jsx";
import { SectionLoading } from "../../components/Loading";

import {
  getAdminProgrammes,
  getAdminDepartments,
  getAcademicSessions,
  getProgrammeCapacities,
  createAdminProgramme,
  updateAdminProgramme,
} from "../../lib/api";

// Handles common API response envelopes without silently
// treating an unexpected response as an empty list.
function extractList(response, keys = []) {
  const containers = [
    response?.data?.data,
    response?.data,
    response,
  ];

  for (const container of containers) {
    if (Array.isArray(container)) {
      return container;
    }

    if (!container || typeof container !== "object") {
      continue;
    }

    if (Array.isArray(container.items)) {
      return container.items;
    }

    for (const key of keys) {
      if (Array.isArray(container[key])) {
        return container[key];
      }
    }
  }

  throw new Error(
    "The server returned an unexpected data format. Please refresh and try again."
  );
}

export default function Programmes() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");

  const [modal, setModal] = useState({
    open: false,
    mode: "create",
    programme: null,
  });

  const [programmeName, setProgrammeName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [duration, setDuration] = useState("4");
  const [requirements, setRequirements] = useState("");

  const [deactivateModal, setDeactivateModal] = useState({
    open: false,
    programme: null,
  });

  const [notification, setNotification] = useState(null);

  // -----------------------------
  // Notifications
  // -----------------------------

  useEffect(() => {
    if (!notification) return;

    const timer = window.setTimeout(() => {
      setNotification(null);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [notification]);

  function showNotification(type, message) {
    setNotification({ type, message });
  }

  // -----------------------------
  // Programmes
  // -----------------------------

  const {
    data: programmes = [],
    isLoading: programmesLoading,
    isFetching: programmesFetching,
    error: programmesError,
    refetch: refetchProgrammes,
  } = useQuery({
    queryKey: ["admin-programmes"],
    queryFn: async () => {
      const response = await getAdminProgrammes();

      return extractList(response, [
        "programmes",
        "items",
      ]);
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // -----------------------------
  // Departments
  // -----------------------------

  const {
    data: departments = [],
    isLoading: departmentsLoading,
    isFetching: departmentsFetching,
    error: departmentsError,
    refetch: refetchDepartments,
  } = useQuery({
    queryKey: ["admin-departments"],
    queryFn: async () => {
      const response = await getAdminDepartments();

      return extractList(response, [
        "departments",
        "items",
      ]);
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // -----------------------------
  // Academic sessions
  // -----------------------------

  const {
    data: academicSessions = [],
    isLoading: academicSessionsLoading,
    isFetching: academicSessionsFetching,
    error: academicSessionsError,
    refetch: refetchAcademicSessions,
  } = useQuery({
    queryKey: ["academic-sessions"],
    queryFn: async () => {
      const response = await getAcademicSessions();

      return extractList(response, [
        "academic_sessions",
        "sessions",
        "items",
      ]);
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const currentAcademicSession = academicSessions.find(
    (session) => session.is_current
  );

  // -----------------------------
  // Programme capacities
  // -----------------------------

  const {
    data: programmeCapacities = [],
    isLoading: programmeCapacitiesLoading,
    isFetching: programmeCapacitiesFetching,
    error: programmeCapacitiesError,
    refetch: refetchProgrammeCapacities,
  } = useQuery({
    queryKey: [
      "programme-capacities",
      currentAcademicSession?.id,
    ],
    queryFn: async () => {
      if (!currentAcademicSession?.id) {
        return [];
      }

      const response = await getProgrammeCapacities(
        currentAcademicSession.id
      );

      return extractList(response, [
        "capacities",
        "programme_capacities",
        "items",
      ]);
    },
    enabled: Boolean(currentAcademicSession?.id),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // -----------------------------
  // Create programme
  // -----------------------------

  const createMutation = useMutation({
    mutationFn: async () => {
      const name = programmeName.trim();

      if (!name) {
        throw new Error("Programme name is required.");
      }

      if (!departmentId) {
        throw new Error("Please select a department.");
      }

      const duplicate = programmes.some(
        (programme) =>
          programme.name?.trim().toLowerCase() ===
            name.toLowerCase() &&
          String(programme.department_id) === String(departmentId)
      );

      if (duplicate) {
        throw new Error(
          "A programme with this name already exists in this department."
        );
      }

      return createAdminProgramme({
        name,
        department_id: departmentId,
        duration_years: Number(duration) || 0,
        requirements: requirements.trim(),
      });
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-programmes"],
      });

      setModal({
        open: false,
        mode: "create",
        programme: null,
      });

      resetForm();

      showNotification(
        "success",
        "Programme created successfully."
      );
    },

    onError: (error) => {
      showNotification(
        "error",
        error?.message || "Failed to create programme."
      );
    },
  });

  // -----------------------------
  // Edit programme
  // -----------------------------

  const updateMutation = useMutation({
    mutationFn: async () => {
      const programme = modal.programme;
      const name = programmeName.trim();

      if (!programme?.id) {
        throw new Error("Programme ID is missing.");
      }

      if (!name) {
        throw new Error("Programme name is required.");
      }

      if (!departmentId) {
        throw new Error("Please select a department.");
      }

      const duplicate = programmes.some(
        (item) =>
          item.id !== programme.id &&
          item.name?.trim().toLowerCase() ===
            name.toLowerCase() &&
          String(item.department_id) === String(departmentId)
      );

      if (duplicate) {
        throw new Error(
          "A programme with this name already exists in this department."
        );
      }

      return updateAdminProgramme(programme.id, {
        name,
        department_id: departmentId,
        duration_years: Number(duration) || 0,
        requirements: requirements.trim(),
      });
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-programmes"],
      });

      setModal({
        open: false,
        mode: "create",
        programme: null,
      });

      resetForm();

      showNotification(
        "success",
        "Programme updated successfully."
      );
    },

    onError: (error) => {
      showNotification(
        "error",
        error?.message || "Failed to update programme."
      );
    },
  });

  // -----------------------------
  // Activate / deactivate
  // -----------------------------

  const statusMutation = useMutation({
    mutationFn: async ({ programme, isActive }) => {
      if (!programme?.id) {
        throw new Error("Programme ID is missing.");
      }

      return updateAdminProgramme(programme.id, {
        is_active: isActive,
      });
    },

    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-programmes"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["admin-departments"],
      });

      setDeactivateModal({
        open: false,
        programme: null,
      });

      showNotification(
        "success",
        variables.isActive
          ? "Programme activated successfully."
          : "Programme deactivated successfully."
      );
    },

    onError: (error) => {
      showNotification(
        "error",
        error?.message || "Failed to update programme status."
      );
    },
  });

  // -----------------------------
  // Search
  // -----------------------------

  const filteredProgrammes = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return programmes;

    return programmes.filter((programme) => (
      programme.name?.toLowerCase().includes(value) ||
      programme.code?.toLowerCase().includes(value) ||
      programme.department_name?.toLowerCase().includes(value) ||
      programme.faculty_name?.toLowerCase().includes(value)
    ));
  }, [programmes, search]);

  // -----------------------------
  // Form helpers
  // -----------------------------

  function resetForm() {
    setProgrammeName("");
    setDepartmentId("");
    setDuration("4");
    setRequirements("");
  }

  function openCreateModal() {
    resetForm();

    setDepartmentId(departments[0]?.id ?? "");

    setModal({
      open: true,
      mode: "create",
      programme: null,
    });
  }

  function openEditModal(programme) {
    setProgrammeName(programme.name ?? "");
    setDepartmentId(programme.department_id ?? "");

    setDuration(
      programme.duration_years
        ? String(programme.duration_years)
        : "4"
    );

    setRequirements(programme.requirements ?? "");

    setModal({
      open: true,
      mode: "edit",
      programme,
    });
  }

  function closeModal() {
    if (
      createMutation.isPending ||
      updateMutation.isPending
    ) {
      return;
    }

    setModal({
      open: false,
      mode: "create",
      programme: null,
    });

    resetForm();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (modal.mode === "edit") {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  }

  function openDeactivateModal(programme) {
    setDeactivateModal({
      open: true,
      programme,
    });
  }

  function closeDeactivateModal() {
    if (statusMutation.isPending) return;

    setDeactivateModal({
      open: false,
      programme: null,
    });
  }

  // -----------------------------
  // Loading and errors
  // -----------------------------

  const isLoading =
    programmesLoading ||
    departmentsLoading ||
    academicSessionsLoading ||
    programmeCapacitiesLoading;

  const isFetching =
    programmesFetching ||
    departmentsFetching ||
    academicSessionsFetching ||
    programmeCapacitiesFetching;

  const error =
    programmesError ||
    departmentsError ||
    academicSessionsError ||
    programmeCapacitiesError;

  async function retryRequests() {
    await Promise.all([
      refetchProgrammes(),
      refetchDepartments(),
      refetchAcademicSessions(),
    ]);
  }

  // -----------------------------
  // Table columns
  // -----------------------------

  const columns = [
    {
      key: "name",
      label: "Programme",
      render: (programme) => (
        <div className="min-w-[170px]">
          <div className="font-semibold text-gray-900">
            {programme.name}
          </div>

          {programme.code && (
            <div className="mt-1 text-xs text-gray-400">
              {programme.code}
            </div>
          )}
        </div>
      ),
    },

    {
      key: "department_name",
      label: "Department",
      render: (programme) => (
        <div>
          <div className="text-gray-700">
            {programme.department_name || "—"}
          </div>

          {programme.faculty_name && (
            <div className="mt-1 text-xs text-gray-400">
              {programme.faculty_name}
            </div>
          )}
        </div>
      ),
    },

    {
      key: "duration_years",
      label: "Duration",
      render: (programme) => (
        <span className="text-gray-600">
          {programme.duration_years
            ? `${programme.duration_years} years`
            : "—"}
        </span>
      ),
    },

    {
      key: "capacity",
      label: "Capacity",
      render: (programme) => {
        const capacityRecord = programmeCapacities.find(
          (item) =>
            String(item.programme_id) === String(programme.id)
        );

        return (
          <span className="font-medium text-gray-700">
            {capacityRecord?.capacity ?? "—"}
          </span>
        );
      },
    },

    {
      key: "requirements",
      label: "Requirements",
      render: (programme) => (
        <span
          className="block max-w-xs truncate text-gray-500"
          title={programme.requirements || ""}
        >
          {programme.requirements || "—"}
        </span>
      ),
    },

    {
      key: "status",
      label: "Status",
      render: (programme) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
            programme.is_active
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15"
              : "bg-gray-100 text-gray-500 ring-1 ring-gray-500/10"
          }`}
        >
          <span
            className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
              programme.is_active
                ? "bg-emerald-500"
                : "bg-gray-400"
            }`}
          />
          {programme.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },

    {
      key: "actions",
      label: "",
      align: "right",
      render: (programme) => (
        <ActionMenu
          trigger={
            <MoreHorizontal size={18} strokeWidth={1.8} />
          }
          items={[
            {
              label: "Edit",
              icon: Pencil,
              onClick: () => openEditModal(programme),
            },

            programme.is_active
              ? {
                  label: "Deactivate",
                  icon: Power,
                  danger: true,
                  onClick: () => openDeactivateModal(programme),
                }
              : {
                  label: "Activate",
                  icon: Power,
                  onClick: () =>
                    statusMutation.mutate({
                      programme,
                      isActive: true,
                    }),
                },
          ]}
        />
      ),
    },
  ];

  // -----------------------------
  // Page
  // -----------------------------

  return (
    <div className="relative space-y-5">
      {/* Notification */}

      {notification && (
        <div
          className={`fixed right-6 top-6 z-[100] flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
            notification.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {notification.message}
        </div>
      )}

      <PageHeader
        eyebrow="System · Academic structure"
        title="Programmes"
        description="Manage academic programmes, department assignments, entry requirements and admission capacity."
        action={
          <Button
            variant="gold"
            onClick={openCreateModal}
            disabled={
              departmentsLoading ||
              departments.length === 0
            }
          >
            <Plus size={15} />
            Add Programme
          </Button>
        }
      />

      {/* Summary / current session */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <GraduationCap size={20} />
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-800">
              Academic programmes
            </p>
            <p className="text-xs text-gray-500">
              {programmes.length} programme
              {programmes.length === 1 ? "" : "s"} registered
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
            Current academic session
          </p>
          <p className="mt-1 text-sm font-medium text-gray-700">
            {currentAcademicSession?.name ||
              currentAcademicSession?.session_name ||
              "Not available"}
          </p>
        </div>
      </div>

      {/* Search and refresh */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by programme, code or department..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-red-300 focus:ring-2 focus:ring-red-100"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-gray-700"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isFetching && !isLoading && (
            <span className="flex items-center gap-1.5 text-xs text-gray-400">
              <Loader2 size={13} className="animate-spin" />
              Updating...
            </span>
          )}

          <Button
            variant="ghost"
            onClick={retryRequests}
            disabled={isFetching}
          >
            <RefreshCw
              size={14}
              className={isFetching ? "animate-spin" : ""}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Error */}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-red-700">
              Unable to load programme information
            </p>
            <p className="mt-1 text-xs text-red-600">
              {error.message || "A network error occurred. Please try again."}
            </p>
          </div>

          <Button
            variant="ghost"
            onClick={retryRequests}
            disabled={isFetching}
          >
            <RefreshCw size={14} />
            Try again
          </Button>
        </div>
      )}

      {/* Table */}

      {isLoading ? (
        <SectionLoading text="Loading academic programmes..." />
      ) : (
        <div className="overflow-hidden rounded-xl">
          <DataTable
            columns={columns}
            rows={filteredProgrammes}
            rowKey="id"
            emptyLabel={
              search
                ? "No programmes match your search."
                : "No programmes found."
            }
          />
        </div>
      )}

      {/* Create / Edit modal */}

      <Modal
        open={modal.open}
        onClose={closeModal}
        title={
          modal.mode === "edit"
            ? "Edit programme"
            : "Add a programme"
        }
        description={
          modal.mode === "edit"
            ? "Update the programme details and department assignment."
            : "Create a programme and assign it to a department."
        }
        width="max-w-lg"
      >
        <form
          id="programme-form"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <Field label="Programme name">
            <TextInput
              name="name"
              placeholder="e.g. B.Sc. Cybersecurity"
              value={programmeName}
              onChange={(event) =>
                setProgrammeName(event.target.value)
              }
              required
            />
          </Field>

          <Field label="Department">
            <Select
              name="department"
              value={departmentId}
              onChange={(event) =>
                setDepartmentId(event.target.value)
              }
              required
            >
              <option value="" disabled>
                Select department
              </option>

              {departments.map((department) => (
                <option
                  key={department.id}
                  value={department.id}
                >
                  {department.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Duration (years)">
            <TextInput
              name="duration"
              type="number"
              min="1"
              placeholder="e.g. 4"
              value={duration}
              onChange={(event) =>
                setDuration(event.target.value)
              }
              required
            />
          </Field>

          <Field label="Entry requirements">
            <TextInput
              name="requirements"
              placeholder="e.g. 5 O'Level credits incl. Maths, English"
              value={requirements}
              onChange={(event) =>
                setRequirements(event.target.value)
              }
              required
            />
          </Field>
        </form>

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-5 mt-5">
          <Button
            variant="ghost"
            onClick={closeModal}
            type="button"
            disabled={
              createMutation.isPending ||
              updateMutation.isPending
            }
          >
            Cancel
          </Button>

          <Button
            variant="primary"
            type="submit"
            form="programme-form"
            disabled={
              createMutation.isPending ||
              updateMutation.isPending
            }
          >
            {(createMutation.isPending ||
              updateMutation.isPending) && (
              <Loader2 size={15} className="animate-spin" />
            )}

            {modal.mode === "edit"
              ? "Save changes"
              : "Create programme"}
          </Button>
        </div>
      </Modal>

      {/* Deactivate confirmation */}

      <Modal
        open={deactivateModal.open}
        onClose={closeDeactivateModal}
        title="Deactivate programme?"
        description={
          deactivateModal.programme
            ? `This will deactivate ${deactivateModal.programme.name}. It will no longer be active in the academic structure.`
            : ""
        }
      >
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-5 mt-5">
          <Button
            variant="ghost"
            onClick={closeDeactivateModal}
            disabled={statusMutation.isPending}
          >
            Cancel
          </Button>

          <Button
            variant="danger"
            onClick={() => {
              statusMutation.mutate({
                programme: deactivateModal.programme,
                isActive: false,
              });
            }}
            disabled={statusMutation.isPending}
          >
            {statusMutation.isPending && (
              <Loader2 size={15} className="animate-spin" />
            )}
            Deactivate
          </Button>
        </div>
      </Modal>
    </div>
  );
}
