'use client';

import type React from 'react';
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import type { RootState } from '../../redux/store'; // Adjust path as needed
import { useRefreshTokenMutation } from '../../services/api'; // Adjust path as needed

interface ProtectedRouteProps {
  allowedRoles: string[];
  children?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { userInfo, isAuthenticated } = useSelector(
    (state: RootState) => state.auth,
  );
  const [refreshToken] = useRefreshTokenMutation();
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuthAndRefresh = async () => {
      if (!isAuthenticated) {
        try {
          // Attempt to refresh token if not authenticated
          await refreshToken(null).unwrap();
          // If refresh succeeds, state.auth.isAuthenticated will be true due to extraReducers
        } catch (err) {
          // If refresh fails, redirect to login
          console.error('Refresh token failed, redirecting to login:', err);
          navigate('/auth/signin', { replace: true });
        }
      }
    };
    checkAuthAndRefresh();
  }, [isAuthenticated, refreshToken, navigate]);

  if (!isAuthenticated) {
    // While checking or if refresh failed, navigate to login immediately
    return <Navigate to="/auth/signin" replace />;
  }

  // If authenticated, check role authorization
  if (userInfo && allowedRoles.includes(userInfo.role)) {
    return children ? <>{children}</> : <Outlet />;
  } else {
    // Not authorized for this role, redirect to unauthorized page or dashboard
    console.warn(
      `User ${userInfo?.email} (${userInfo?.role}) not authorized for roles: ${allowedRoles.join(
        ', ',
      )}`,
    );
    return <Navigate to="/" replace />; // Redirect to dashboard or a dedicated unauthorized page
  }
};

export default ProtectedRoute;
