<<<<<<< HEAD

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getToken, getRefreshToken } from "../lib/api";

export default function ProtectedRoute() {
  const location = useLocation();

  const accessToken = getToken();
  const refreshToken = getRefreshToken();


  if (!accessToken && !refreshToken) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}
=======
import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getToken } from "../lib/api";

export default function ProtectedRoute() {
  const location = useLocation();
  const token = getToken();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
>>>>>>> origin/main
