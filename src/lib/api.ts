const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://edunova-backend-stn1.onrender.com/api/v1";

const ACCESS_TOKEN_KEY = "edunova_token";
const REFRESH_TOKEN_KEY = "edunova_refresh_token";

// Access token helpers
export const getToken = () => sessionStorage.getItem(ACCESS_TOKEN_KEY);

export const setToken = (token: string) =>
  sessionStorage.setItem(ACCESS_TOKEN_KEY, token);

export const getRefreshToken = () =>
  sessionStorage.getItem(REFRESH_TOKEN_KEY);

export const setRefreshToken = (token: string) =>
  sessionStorage.setItem(REFRESH_TOKEN_KEY, token);

export const clearToken = () =>
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);

export const clearAuthTokens = () => {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
};

// Notify the application when authentication is cleared.
export const clearAuthSession = () => {
  clearAuthTokens();

  window.dispatchEvent(new Event("auth:session-expired"));
};

const REQUEST_TIMEOUT = 30000;

interface ApiOptions extends RequestInit {
  auth?: boolean;
  loadingKey?: string;
}

class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let refreshPromise: Promise<string> | null = null;

// ==========================================
// FRIENDLY ERROR MESSAGES
// ==========================================

const getFriendlyErrorMessage = (
  status: number,
  backendMessage?: string
): string => {
  switch (status) {
    case 400:
      return backendMessage || "The request could not be processed. Please check your information.";

    case 401:
      return backendMessage || "Your login details are incorrect or your session is no longer valid.";

    case 403:
      return "You don't have permission to perform this action.";

    case 404:
      return "The requested information could not be found.";

    case 408:
      return "The request took too long. Please check your connection and try again.";

    case 409:
      return backendMessage || "This action conflicts with existing information.";

    case 422:
      return backendMessage || "Some information needs attention. Please review your entries.";

    case 429:
      return "Too many requests. Please wait a moment before trying again.";

    case 500:
      return "Something went wrong on our end. Please try again shortly.";

    case 502:
    case 503:
    case 504:
      return "EduNova is temporarily unavailable. Please try again shortly.";

    default:
      return backendMessage || "Something went wrong. Please try again.";
  }
};

// ==========================================
// RESPONSE PARSER
// ==========================================

async function parseResponse(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// ==========================================
// FETCH WITH TIMEOUT
// ==========================================

const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {}
): Promise<Response> => {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT);

  const externalSignal = options.signal;

  const abortFromExternalSignal = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener(
        "abort",
        abortFromExternalSignal
      );
    }
  }

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new ApiError(
        "This request is taking longer than expected. Please check your internet connection and try again."
      );
    }

    if (externalSignal?.aborted) {
      throw new ApiError("The request was cancelled.");
    }

    if (!navigator.onLine) {
      throw new ApiError(
        "You're currently offline. Please check your internet connection and try again."
      );
    }

    if (error instanceof TypeError) {
      throw new ApiError(
        "We couldn't connect to EduNova. Please check your internet connection and try again."
      );
    }

    throw new ApiError(
      "We couldn't complete your request. Please try again."
    );
  } finally {
    window.clearTimeout(timeoutId);

    externalSignal?.removeEventListener(
      "abort",
      abortFromExternalSignal
    );
  }
};

// ==========================================
// TOKEN REFRESH
// ==========================================

async function refreshAccessToken(): Promise<string> {
  try {
    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      throw new ApiError(
        "Your session has expired. Please log in again.",
        401
      );
    }

    const response = await fetchWithTimeout(
      `${BASE_URL}/auth/refresh`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${refreshToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await parseResponse(response);

    if (!response.ok) {
      throw new ApiError(
        getFriendlyErrorMessage(
          response.status,
          data?.message
        ),
        response.status
      );
    }

    const tokenData = data?.data ?? data;

    const newAccessToken = tokenData?.access_token;
    const newRefreshToken = tokenData?.refresh_token;

    if (!newAccessToken || !newRefreshToken) {
      throw new ApiError(
        "Invalid session refresh response.",
        401
      );
    }

    // Save the new token pair.
    setToken(newAccessToken);
    setRefreshToken(newRefreshToken);

    return newAccessToken;
  } catch (error) {
    clearAuthSession();

    if (window.location.pathname !== "/login") {
      window.location.assign("/login");
    }

    throw error instanceof ApiError
      ? error
      : new ApiError(
          "Your session has expired. Please log in again.",
          401
        );
  }
}

// ==========================================
// API REQUEST
// ==========================================

async function apiFetch(
  path: string,
  options: ApiOptions = {}
) {
  const {
    auth = true,
    headers,
    loadingKey = path,
    ...rest
  } = options;

  // Notify the application that a request has started.
  window.dispatchEvent(
    new CustomEvent("edunova:request-start", {
      detail: { key: loadingKey },
    })
  );

  try {
    const sendRequest = async (token?: string) => {
      const finalHeaders = new Headers(headers);

      if (
        rest.body &&
        !(rest.body instanceof FormData)
      ) {
        finalHeaders.set(
          "Content-Type",
          "application/json"
        );
      }

      if (auth && token) {
        finalHeaders.set(
          "Authorization",
          `Bearer ${token}`
        );
      }

      return fetchWithTimeout(
        `${BASE_URL}${path}`,
        {
          ...rest,
          headers: finalHeaders,
        }
      );
    };

    const originalToken = auth ? getToken() : null;

    let response = await sendRequest(
      originalToken ?? undefined
    );

    // Refresh only protected requests that return 401.
    if (response.status === 401 && auth) {
      let newAccessToken: string;

      const currentToken = getToken();

      // Another request may already have refreshed the token.
      if (
        currentToken &&
        currentToken !== originalToken
      ) {
        newAccessToken = currentToken;
      } else {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(
            () => {
              refreshPromise = null;
            }
          );
        }

        newAccessToken = await refreshPromise;
      }

      // Retry the original request only once.
      response = await sendRequest(newAccessToken);

      if (response.status === 401) {
        clearAuthSession();

        if (window.location.pathname !== "/login") {
          window.location.assign("/login");
        }

        throw new ApiError(
          "Your session has expired. Please log in again.",
          401
        );
      }
    }

    const data = await parseResponse(response);

    if (!response.ok) {
      throw new ApiError(
        getFriendlyErrorMessage(
          response.status,
          data?.message ||
            data?.error ||
            data?.msg
        ),
        response.status
      );
    }

    return data;
  } catch (error) {
    const apiError =
      error instanceof ApiError
        ? error
        : new ApiError(
            "Something went wrong. Please try again."
          );

    // Notify the application of the error.
    if (
      apiError.message !== "The request was cancelled."
    ) {
      window.dispatchEvent(
        new CustomEvent("edunova:api-error", {
          detail: {
            message: apiError.message,
          },
        })
      );
    }

    throw apiError;
  } finally {
    // Always notify the application that the request ended.
    window.dispatchEvent(
      new CustomEvent("edunova:request-end", {
        detail: { key: loadingKey },
      })
    );
  }
}

function getErrorMessage(data: any, status: number) {
  return (
    data?.message ||
    data?.error ||
    `Request failed (${status})`
  );
}

// Make an API request with the supplied access token.
async function sendRequest(
  path: string,
  options: ApiOptions,
  token?: string
) {
  const { auth = true, headers, ...rest } = options;

  const finalHeaders = new Headers(headers);

  if (rest.body && !(rest.body instanceof FormData)) {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (auth && token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
  });
}


export function register(payload: {
  first_name: string
  last_name: string
  phone_number: string
  email: string
  password: string
  programme_name: string
}) {
  return apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    auth: false
  })
}
function getTokenPayload(token: string) {
  try {
    const payload = token.split(".")[1];

    if (!payload) return null;

    const base64 = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    return JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))
    );
  } catch {
    return null;
  }
}

function normalizeRole(role: any): string {
  if (typeof role === "object" && role !== null) {
    role = role.name ?? role.role ?? role.value;
  }

  return String(role ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export async function login(email: string, password: string) {
  const data = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    auth: false,
  });

  const tokenData = data?.data ?? data;

  if (!tokenData?.access_token || !tokenData?.refresh_token) {
    throw new Error(
      "Login response did not contain both authentication tokens."
    );
  }

  // Read the roles returned in the user object and access token.
  const user = tokenData.user;
  const tokenPayload = getTokenPayload(tokenData.access_token);

  const userRoles = Array.isArray(user?.roles)
    ? user.roles
    : user?.roles
      ? [user.roles]
      : [];

  const tokenRoles = Array.isArray(tokenPayload?.roles)
    ? tokenPayload.roles
    : tokenPayload?.roles
      ? [tokenPayload.roles]
      : [];

  const allRoles = [
    ...userRoles,
    ...tokenRoles,
    user?.role,
    tokenData?.role,
  ].filter(Boolean);

  const isSuperAdmin = allRoles.some(
    (role) => normalizeRole(role) === "superadmin"
  );

  // Reject unauthorized accounts BEFORE saving tokens.
  if (!isSuperAdmin) {
    clearAuthTokens();

    throw new Error(
      "Access denied. This portal is restricted to Super Admin accounts. Please use the appropriate EduNova portal."
    );
  }

  // Only Super Admin accounts reach this point.
  setToken(tokenData.access_token);
  setRefreshToken(tokenData.refresh_token);

  return data;
}

export async function logout() {
  const result = await apiFetch("/auth/logout", {
    method: "POST",
  });

  clearAuthTokens();

  window.dispatchEvent(new Event("auth:session-expired"));

  return result;
}

export function verifyEmail(email: string, otp: string) {
  return apiFetch("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({
      email,
      otp,
    }),
    auth: false,
  })
}

// ---- Applicant profile ----
export const initProfile = () => apiFetch("/admission/profile", { method: "POST", body: JSON.stringify({}) })
export const getProfile = () => apiFetch("/admission/profile", { method: "GET" })
export const updateProfile = (payload: Record<string, any>) => apiFetch("/admission/profile", { method: "PATCH", body: JSON.stringify(payload) })

// ---- Documents ----
export async function uploadDocument(file: File, documentType: string) {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("document_type", documentType)
  return apiFetch("/admission/upload", { method: "POST", body: formData })
}

// ---- Applications ----
export const createApplication = (programmeName: string) =>
  apiFetch("/admission/applications", {
    method: "POST",
    body: JSON.stringify({
      programme_name: programmeName,
    }),
  })
export const getApplications = () => apiFetch("/admission/applications", { method: "GET" })
export const submitApplication = (applicationId: string) => apiFetch(`/admission/applications/${applicationId}/submit`, { method: "POST" })
export const acceptAdmission = (applicationId: string) => apiFetch(`/admission/applications/${applicationId}/accept`, { method: "POST" })
export const getAcademicSessions = () =>
  apiFetch("/superadmin/academic-sessions", {
    method: "GET",
  })
  export const createAcademicSession = (name: string) =>
  apiFetch("/superadmin/academic-sessions", {
    method: "POST",
    body: JSON.stringify({ name }),
  })
  export const updateApplicationWindow = (
  sessionId: string,
  applicationStartDate: string,
  applicationEndDate: string
) =>
  apiFetch(
    `/superadmin/academic-sessions/${sessionId}/application-window`,
    {
      method: "PATCH",
      body: JSON.stringify({
        application_start_date: applicationStartDate,
        application_end_date: applicationEndDate,
      }),
    }
  )
  export const getApplicationWindow = (sessionId: string) =>
  apiFetch(
    `/superadmin/academic-sessions/${sessionId}/application-window`,
    {
      method: "GET",
    }
  )
  export const setCurrentAcademicSession = (sessionId: string) =>
  apiFetch(
    `/superadmin/academic-sessions/${sessionId}/current`,
    {
      method: "PATCH",
    }
  )
  export const getAdminDashboardSummary = () =>
  apiFetch("/admin/dashboard/summary", {
    method: "GET",
  })
  export const getAdminApplications = (status?: string) =>
  apiFetch(
    status
      ? `/admin/applications/?status=${encodeURIComponent(status)}`
      : "/admin/applications/",
    {
      method: "GET",
    }
  )
  export const getAdminApplicationDetails = (applicationId: string) =>
  apiFetch(`/superadmin/${applicationId}`, {
    method: "GET",
  })
 export const reviewAdminApplication = (
  applicationId: string,
  status: "UNDER_REVIEW" | "OFFERED" | "REJECTED",
  remarks?: string
) =>
  apiFetch(`/superadmin/${applicationId}/review`, {
    method: "POST",
    body: JSON.stringify({
      status,
      ...(remarks ? { remarks } : {}),
    }),
  });
  export const getApplicationReviews = (applicationId: string) =>
  apiFetch(`/superadmin/${applicationId}/reviews`, {
    method: "GET",
  });
  export const getAdminApplicants = (params?: {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
}) => {
  const query = new URLSearchParams();

  if (params?.page) query.set("page", String(params.page));
  if (params?.per_page) query.set("per_page", String(params.per_page));
  if (params?.search) query.set("search", params.search);
  if (params?.status) query.set("status", params.status);

  const queryString = query.toString();

  return apiFetch(
    `/admin/applicants/${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
    }
  );
};
export const getAdminAdmissionsSummary = (academicSessionId?: string) =>
  apiFetch(
    academicSessionId
      ? `/admin/admissions/summary?academic_session_id=${encodeURIComponent(
          academicSessionId
        )}`
      : "/admin/admissions/summary",
    {
      method: "GET",
    }
  );
  export const getAdminDocuments = (params?: {
  page?: number;
  per_page?: number;
  review_status?: string;
  system_status?: string;
  search?: string;
}) => {
  const query = new URLSearchParams();

  if (params?.page) query.set("page", String(params.page));
  if (params?.per_page) query.set("per_page", String(params.per_page));
  if (params?.review_status) query.set("review_status", params.review_status);
  if (params?.system_status) query.set("system_status", params.system_status);
  if (params?.search) query.set("search", params.search);

  const queryString = query.toString();

  return apiFetch(
    `/admin/documents/${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
    }
  );
};
export const reviewAdminDocument = (
  documentId: string,
  status: "ACCEPTED" | "REJECTED",
  reviewNote?: string
) =>
  apiFetch(`/admin/documents/${documentId}/review`, {
    method: "PATCH",
    body: JSON.stringify({
      status,
      ...(reviewNote ? { review_note: reviewNote } : {}),
    }),
  });
export const getSuperAdminPayments = (params?: {
  status?: string;
  payment_method?: string;
  search?: string;
}) => {
  const query = new URLSearchParams();

  if (params?.status) {
    query.set("status", params.status);
  }

  if (params?.payment_method) {
    query.set("payment_method", params.payment_method);
  }

  if (params?.search) {
    query.set("search", params.search);
  }

  const queryString = query.toString();

  return apiFetch(
    `/superadmin/payments${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
    }
  );
};

export const getSuperAdminPaymentDetails = (paymentId: string) =>
  apiFetch(`/superadmin/payments/${paymentId}`, {
    method: "GET",
  });
 export const getAdminFaculties = () =>
  apiFetch("/superadmin/faculties", {
    method: "GET",
  });

export const createAdminFaculty = (name: string) =>
  apiFetch("/superadmin/faculties", {
    method: "POST",
    body: JSON.stringify({
      name,
    }),
  });

export const updateAdminFaculty = (
  facultyId: string,
  data: {
    name?: string;
    is_active?: boolean;
  }
) =>
  apiFetch(`/superadmin/faculties/${facultyId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

export const getAdminDepartments = () =>
  apiFetch("/superadmin/departments", {
    method: "GET",
  });

export const createAdminDepartment = (
  name: string,
  facultyId: string
) =>
  apiFetch("/superadmin/departments", {
    method: "POST",
    body: JSON.stringify({
      name,
      faculty_id: facultyId,
    }),
  });

export const updateAdminDepartment = (
  departmentId: string,
  data: {
    name?: string;
    faculty_id?: string;
    is_active?: boolean;
  }
) =>
  apiFetch(`/superadmin/departments/${departmentId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

export const getAdminProgrammes = () =>
  apiFetch("/superadmin/programmes", {
    method: "GET",
  });

export const createAdminProgramme = (data: {
  name: string;
  department_id: string;
  duration_years: number;
  capacity: number;
  requirements: string;
}) =>
  apiFetch("/superadmin/programmes", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateAdminProgramme = (
  programmeId: string,
  data: {
    name?: string;
    department_id?: string;
    duration_years?: number;
    capacity?: number;
    requirements?: string;
    is_active?: boolean;
  }
) =>
  apiFetch(`/superadmin/programmes/${programmeId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
export const getProgrammeCapacities = (
  academicSessionId: string
) =>
  apiFetch(
    `/superadmin/academic-sessions/${academicSessionId}/programme-capacities`,
    {
      method: "GET",
    }
  );

export const createProgrammeCapacity = (data: {
  academic_session_id: string;
  programme_id: string;
  capacity: number;
}) =>
  apiFetch("/superadmin/programme-capacities", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateProgrammeCapacity = (
  capacityId: string,
  capacity: number
) =>
  apiFetch(`/superadmin/programme-capacities/${capacityId}`, {
    method: "PATCH",
    body: JSON.stringify({
      capacity,
    }),
  });
  export const getSemesters = () =>
  apiFetch("/superadmin/semesters/", {
    method: "GET",
  });

export const createSemester = (name: string, order: number) =>
  apiFetch("/superadmin/semesters/", {
    method: "POST",
    body: JSON.stringify({
      name,
      order,
    }),
  });

export const getSemester = (semesterId: string) =>
  apiFetch(`/superadmin/semesters/${semesterId}`, {
    method: "GET",
  });

export const activateSemester = (semesterId: string) =>
  apiFetch(`/superadmin/semesters/${semesterId}/activate`, {
    method: "PATCH",
  });

// const COURSE_POLICIES_URL =
//   "/api/v1/superadmin/course-registration-policies";

export interface CourseRegistrationPolicyPayload {
  academic_session_id: string;
  department_id: string;
  semester_id: string;
  level: number;
  minimum_units: number;
  maximum_units: number;
}
export interface CourseRegistrationPolicy {
  id: string;
  academic_session_id: string;
  department_id: string;
  semester_id: string;
  level: number;
  minimum_units: number;
  maximum_units: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export const getCourseRegistrationPolicies = () =>
  apiFetch("/superadmin/course-registration-policies", {
    method: "GET",
  });

export const getCourseRegistrationPolicy = (policyId: string) =>
  apiFetch(`/superadmin/course-registration-policies/${policyId}`, {
    method: "GET",
  });

export const createCourseRegistrationPolicy = (
  payload: CourseRegistrationPolicyPayload
) =>
  apiFetch("/superadmin/course-registration-policies", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateCourseRegistrationPolicy = (
  policyId: string,
  payload: Partial<CourseRegistrationPolicyPayload>
) =>
  apiFetch(`/superadmin/course-registration-policies/${policyId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const activateCourseRegistrationPolicy = (policyId: string) =>
  apiFetch(
    `/superadmin/course-registration-policies/${policyId}/activate`,
    {
      method: "PATCH",
    }
  );
  export interface AdminCoursePayload {
  code: string;
  title: string;
  credit_units: number;
  level: number;
  semester: number;
  programme_id: string;
}

export interface AdminCourse extends AdminCoursePayload {
  id: string;
  created_at?: string;
  updated_at?: string;
}

export const getAdminCourses = () =>
  apiFetch("/superadmin/courses/");

export const createAdminCourse = (payload: AdminCoursePayload) =>
  apiFetch("/superadmin/courses/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  export const updateAdminCourse = (
  courseId: string,
  payload: {
    code: string;
    title: string;
    credit_units: number;
    level: number;
    semester: number;
    programme_id: string;
  }
) =>
  apiFetch(`/superadmin/courses/${courseId}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  export const overrideProgrammeChangeRequest = (
  requestId: string | number,
  targetStage: string,
  decision: string,
  comments: string
) =>
  apiFetch(`/superadmin/programme-changes/${requestId}/override`, {
    method: "POST",
    body: JSON.stringify({
      target_stage: targetStage,
      decision,
      comments,
    }),
  });
  // ---- Super Admin: Account Management ----

export interface SuperAdminUsersParams {
  role?: string;
  is_active?: boolean;
}

export const getSuperAdminUsers = (
  params?: SuperAdminUsersParams
) => {
  const query = new URLSearchParams();

  if (params?.role) {
    query.set("role", params.role);
  }

  if (params?.is_active !== undefined) {
    query.set("is_active", String(params.is_active));
  }

  const queryString = query.toString();

  return apiFetch(
    `/superadmin/users${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
    }
  );
};

export const assignSuperAdminUserRole = (
  userId: string,
  role: string
) =>
  apiFetch(`/superadmin/users/${userId}/roles`, {
    method: "POST",
    body: JSON.stringify({
      role,
    }),
  });
  export const removeSuperAdminUserRole = (
  userId: string,
  roleId: string
) =>
  apiFetch(`/superadmin/users/${userId}/roles/${roleId}`, {
    method: "DELETE",
  });
  export const deactivateSuperAdminUser = (userId: string) =>
  apiFetch(`/superadmin/users/${userId}/deactivate`, {
    method: "PATCH",
  });

export const activateSuperAdminUser = (userId: string) =>
  apiFetch(`/superadmin/users/${userId}/activate`, {
    method: "PATCH",
  });