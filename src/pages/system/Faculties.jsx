
import { useEffect, useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Plus,
  Pencil,
  MoreHorizontal,
  Search,
  Power,
  X,
  Loader2,
  RefreshCw,
  Building2,
} from "lucide-react";

import {
  PageHeader,
  Button,
  Modal,
  Field,
  TextInput,
  ActionMenu,
} from "../../components/ui.jsx";

import DataTable from "../../components/DataTable.jsx";
import { SectionLoading } from "../../components/Loading";

import {
  getAdminFaculties,
  getAdminDepartments,
  getAdminProgrammes,
  createAdminFaculty,
  updateAdminFaculty,
} from "../../lib/api";


function normalizeFaculty(faculty) {
  return {
    ...faculty,
    id: faculty.id ?? faculty.faculty_id,
    name:
      faculty.name ??
      faculty.faculty_name ??
      "Unnamed faculty",
  };
}


function extractList(response) {
  const list =
    response?.data?.items ??
    response?.data?.faculties ??
    response?.data?.departments ??
    response?.data?.programmes ??
    response?.data ??
    response ??
    [];

  if (!Array.isArray(list)) {
    throw new Error("The server returned an unexpected data format.");
  }

  return list;
}


export default function Faculties() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");

  const [modal, setModal] = useState({
    open: false,
    mode: "create",
    faculty: null,
  });

  const [deactivateModal, setDeactivateModal] = useState({
    open: false,
    faculty: null,
  });

  const [name, setName] = useState("");

  const [notification, setNotification] = useState({
    type: "",
    message: "",
  });


  // Notifications
  const showNotification = (type, message) => {
    setNotification({ type, message });
  };

  useEffect(() => {
    if (!notification.message) return;

    const timer = setTimeout(() => {
      setNotification({ type: "", message: "" });
    }, 4000);

    return () => clearTimeout(timer);
  }, [notification]);


  // Faculties
  const {
    data: faculties = [],
    isLoading: facultiesLoading,
    isFetching: facultiesFetching,
    error: facultiesError,
    refetch: refetchFaculties,
  } = useQuery({
    queryKey: ["admin-faculties"],

    queryFn: async () => {
      const response = await getAdminFaculties();

      return extractList(response).map(normalizeFaculty);
    },

    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });


  // Departments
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

      return extractList(response);
    },

    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });


  // Programmes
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

      return extractList(response);
    },

    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });


  // Loading and errors
  const isLoading =
    facultiesLoading ||
    departmentsLoading ||
    programmesLoading;

  const isFetching =
    facultiesFetching ||
    departmentsFetching ||
    programmesFetching;

  const error =
    facultiesError ||
    departmentsError ||
    programmesError;

  const retryRequests = async () => {
    await Promise.all([
      refetchFaculties(),
      refetchDepartments(),
      refetchProgrammes(),
    ]);
  };


  // Faculty counts
  const facultyRows = useMemo(() => {
    return faculties.map((faculty) => {
      const facultyDepartments = departments.filter(
        (department) =>
          (department.faculty_id ?? department.faculty?.id) ===
          faculty.id
      );

      const departmentIds = new Set(
        facultyDepartments.map(
          (department) => department.id ?? department.department_id
        )
      );

      const facultyProgrammes = programmes.filter(
        (programme) =>
          departmentIds.has(
            programme.department_id ??
            programme.department?.id
          )
      );

      return {
        ...faculty,
        departments: facultyDepartments.length,
        programmes: facultyProgrammes.length,
      };
    });
  }, [faculties, departments, programmes]);


  // Search
  const filteredFaculties = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return facultyRows;

    return facultyRows.filter((faculty) => {
      return (
        faculty.name?.toLowerCase().includes(value) ||
        faculty.code?.toLowerCase().includes(value)
      );
    });
  }, [facultyRows, search]);


  // Create faculty
  const createMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = name.trim();

      if (!trimmedName) {
        throw new Error("Faculty name is required.");
      }

      const existingFaculty = faculties.find(
        (faculty) =>
          faculty.name?.trim().toLowerCase() ===
          trimmedName.toLowerCase()
      );

      if (existingFaculty) {
        throw new Error("A faculty with this name already exists.");
      }

      return createAdminFaculty(trimmedName);
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-faculties"],
      });

      setModal({
        open: false,
        mode: "create",
        faculty: null,
      });

      setName("");

      showNotification(
        "success",
        "Faculty created successfully."
      );
    },

    onError: (error) => {
      showNotification(
        "error",
        error?.message || "Failed to create faculty."
      );
    },
  });


  // Update faculty
  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!modal.faculty?.id) {
        throw new Error("Faculty ID is missing.");
      }

      const trimmedName = name.trim();

      if (!trimmedName) {
        throw new Error("Faculty name is required.");
      }

      const existingFaculty = faculties.find(
        (faculty) =>
          faculty.id !== modal.faculty.id &&
          faculty.name?.trim().toLowerCase() ===
            trimmedName.toLowerCase()
      );

      if (existingFaculty) {
        throw new Error("A faculty with this name already exists.");
      }

      return updateAdminFaculty(modal.faculty.id, {
        name: trimmedName,
      });
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-faculties"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-departments"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-programmes"],
        }),
      ]);

      setModal({
        open: false,
        mode: "create",
        faculty: null,
      });

      setName("");

      showNotification(
        "success",
        "Faculty updated successfully."
      );
    },

    onError: (error) => {
      showNotification(
        "error",
        error?.message || "Failed to update faculty."
      );
    },
  });


  // Activate / deactivate faculty
  const statusMutation = useMutation({
    mutationFn: async ({ faculty, isActive }) => {
      if (!faculty?.id) {
        throw new Error("Faculty ID is missing.");
      }

      return updateAdminFaculty(faculty.id, {
        is_active: isActive,
      });
    },

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-faculties"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-departments"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-programmes"],
        }),
      ]);

      setDeactivateModal({
        open: false,
        faculty: null,
      });

      showNotification(
        "success",
        variables.isActive
          ? "Faculty activated successfully."
          : "Faculty deactivated successfully."
      );
    },

    onError: (error) => {
      showNotification(
        "error",
        error?.message || "Failed to update faculty status."
      );
    },
  });


  // Modal helpers
  const openCreateModal = () => {
    setName("");

    setModal({
      open: true,
      mode: "create",
      faculty: null,
    });
  };

  const openEditModal = (faculty) => {
    setName(faculty.name || "");

    setModal({
      open: true,
      mode: "edit",
      faculty,
    });
  };

  const closeModal = () => {
    if (
      createMutation.isPending ||
      updateMutation.isPending
    ) {
      return;
    }

    setModal({
      open: false,
      mode: "create",
      faculty: null,
    });

    setName("");
  };

  const openDeactivateModal = (faculty) => {
    setDeactivateModal({
      open: true,
      faculty,
    });
  };

  const closeDeactivateModal = () => {
    if (statusMutation.isPending) return;

    setDeactivateModal({
      open: false,
      faculty: null,
    });
  };


  // Table columns
  const columns = [
    {
      key: "name",
      label: "Faculty",
      render: (faculty) => (
        <div>
          <p className="font-medium text-gray-900">
            {faculty.name}
          </p>

          {faculty.code && (
            <p className="mt-0.5 text-xs text-gray-400">
              {faculty.code}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "departments",
      label: "Departments",
      render: (faculty) => (
        <span className="text-sm text-gray-600">
          {faculty.departments}
        </span>
      ),
    },
    {
      key: "programmes",
      label: "Programmes",
      render: (faculty) => (
        <span className="text-sm text-gray-600">
          {faculty.programmes}
        </span>
      ),
    },
    {
      key: "is_active",
      label: "Status",
      render: (faculty) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
            faculty.is_active
              ? "bg-emerald-50 text-emerald-700"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          <span
            className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
              faculty.is_active
                ? "bg-emerald-500"
                : "bg-gray-400"
            }`}
          />

          {faculty.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "",
      render: (faculty) => (
        <ActionMenu
          trigger={
            <MoreHorizontal size={18} strokeWidth={1.8} />
          }
          items={[
            {
              label: "Edit",
              icon: Pencil,
              onClick: () => openEditModal(faculty),
            },
            faculty.is_active
              ? {
                  label: "Deactivate",
                  icon: Power,
                  onClick: () => openDeactivateModal(faculty),
                }
              : {
                  label: "Activate",
                  icon: Power,
                  onClick: () =>
                    statusMutation.mutate({
                      faculty,
                      isActive: true,
                    }),
                },
          ]}
        />
      ),
    },
  ];


  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculties"
        description="Manage faculties and their academic structure."
      >
        <Button
          onClick={openCreateModal}
          className="flex items-center gap-2"
        >
          <Plus size={16} />
          Add Faculty
        </Button>
      </PageHeader>


      {/* Notifications */}
      {notification.message && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            notification.type === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span>{notification.message}</span>

          <button
            type="button"
            onClick={() =>
              setNotification({ type: "", message: "" })
            }
            className="ml-4 opacity-60 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}


      {/* Search */}
      <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search faculties..."
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-50"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>


      {/* Background refresh indicator */}
      {isFetching && !isLoading && !error && (
        <div className="flex items-center justify-end gap-2 text-xs text-gray-500">
          <RefreshCw size={13} className="animate-spin" />
          Updating faculty data...
        </div>
      )}


      {/* Loading */}
      {isLoading ? (
        <SectionLoading text="Loading faculties and academic structure..." />
      ) : error ? (
        /* Error */
        <div className="rounded-xl border border-red-100 bg-red-50 p-6">
          <div className="flex items-start gap-3">
            <Building2
              size={22}
              className="mt-1 text-red-600"
            />

            <div className="flex-1">
              <h3 className="font-semibold text-red-800">
                Unable to load faculty data
              </h3>

              <p className="mt-1 text-sm text-red-700">
                {error.message ||
                  "A network error occurred while retrieving faculty information."}
              </p>

              <button
                type="button"
                onClick={retryRequests}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Table */
        <DataTable
          columns={columns}
          rows={filteredFaculties}
          rowKey="id"
          emptyLabel={
            search
              ? "No faculties match your search."
              : "No faculties found."
          }
        />
      )}


      {/* Create / Edit Modal */}
      <Modal
        open={modal.open}
        onClose={closeModal}
        title={
          modal.mode === "edit"
            ? "Edit Faculty"
            : "Add Faculty"
        }
      >
        <div className="space-y-5">
          <Field label="Faculty name">
            <TextInput
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Faculty of Engineering"
              disabled={
                createMutation.isPending ||
                updateMutation.isPending
              }
            />
          </Field>

          {modal.mode === "edit" && modal.faculty && (
            <div className="rounded-lg bg-gray-50 px-4 py-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Status</span>

                <span
                  className={
                    modal.faculty.is_active
                      ? "text-emerald-600"
                      : "text-gray-500"
                  }
                >
                  {modal.faculty.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={closeModal}
              disabled={
                createMutation.isPending ||
                updateMutation.isPending
              }
            >
              Cancel
            </Button>

            <Button
              type="button"
              onClick={() =>
                modal.mode === "edit"
                  ? updateMutation.mutate()
                  : createMutation.mutate()
              }
              disabled={
                !name.trim() ||
                createMutation.isPending ||
                updateMutation.isPending
              }
              className="flex items-center gap-2"
            >
              {(createMutation.isPending ||
                updateMutation.isPending) && (
                <Loader2 size={15} className="animate-spin" />
              )}

              {createMutation.isPending
                ? "Creating..."
                : updateMutation.isPending
                  ? "Saving..."
                  : modal.mode === "edit"
                    ? "Save Changes"
                    : "Create Faculty"}
            </Button>
          </div>
        </div>
      </Modal>


      {/* Deactivate Modal */}
      <Modal
        open={deactivateModal.open}
        onClose={closeDeactivateModal}
        title="Deactivate Faculty"
      >
        {deactivateModal.faculty && (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100">
                  <Power size={18} className="text-amber-700" />
                </div>

                <div>
                  <p className="font-medium text-gray-900">
                    Deactivate {deactivateModal.faculty.name}?
                  </p>

                  <p className="mt-1 text-sm text-gray-600">
                    This will prevent the faculty from being treated
                    as active, but its academic records will remain
                    in the system.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
                <p className="text-xs text-gray-500">
                  Departments
                </p>

                <p className="mt-1 text-lg font-semibold">
                  {deactivateModal.faculty.departments}
                </p>
              </div>

              <div className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
                <p className="text-xs text-gray-500">
                  Programmes
                </p>

                <p className="mt-1 text-lg font-semibold">
                  {deactivateModal.faculty.programmes}
                </p>
              </div>
            </div>

            {deactivateModal.faculty.departments > 0 && (
              <p className="text-sm text-gray-600">
                This faculty currently has{" "}
                <strong>
                  {deactivateModal.faculty.departments}
                </strong>{" "}
                department
                {deactivateModal.faculty.departments !== 1
                  ? "s"
                  : ""}
                . Deactivating it will not remove those departments
                or programmes.
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={closeDeactivateModal}
                disabled={statusMutation.isPending}
              >
                Cancel
              </Button>

              <Button
                type="button"
                onClick={() =>
                  statusMutation.mutate({
                    faculty: deactivateModal.faculty,
                    isActive: false,
                  })
                }
                disabled={statusMutation.isPending}
                className="flex items-center gap-2"
              >
                {statusMutation.isPending && (
                  <Loader2 size={15} className="animate-spin" />
                )}

                {statusMutation.isPending
                  ? "Deactivating..."
                  : "Deactivate Faculty"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
