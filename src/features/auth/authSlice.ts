import { api } from '@/services/api';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

// Define a type for the auth state
interface AuthState {
  userInfo: {
    _id: string;
    name: string;
    email: string;
    role: string;
    permissions: string[];
  } | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  userInfo: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        _id: string;
        name: string;
        email: string;
        role: string;
        permissions: string[];
      }>,
    ) => {
      state.userInfo = action.payload;
      state.isAuthenticated = true;
      state.error = null;
    },
    logout: (state) => {
      state.userInfo = null;
      state.isAuthenticated = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Handle login mutation
      .addMatcher(api.endpoints.loginAdmin.matchPending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addMatcher(api.endpoints.loginAdmin.matchFulfilled, (state, action) => {
        state.isLoading = false;
        state.userInfo = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addMatcher(api.endpoints.loginAdmin.matchRejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Login failed';
        state.userInfo = null;
        state.isAuthenticated = false;
      })
      // Handle logout mutation
      .addMatcher(api.endpoints.logoutAdmin.matchFulfilled, (state) => {
        state.userInfo = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addMatcher(api.endpoints.logoutAdmin.matchRejected, (state, action) => {
        state.error = action.error.message || 'Logout failed';
      })
      // Handle refresh token mutation
      .addMatcher(api.endpoints.refreshToken.matchFulfilled, (state) => {
        // Refresh token successful means the session is still valid.
        // We don't necessarily get new user info back, just confirmation.
        // If the backend sends updated user info, modify this.
        state.isAuthenticated = true;
        state.error = null;
      })
      .addMatcher(api.endpoints.refreshToken.matchRejected, (state, action) => {
        // If refresh token fails, user is no longer authenticated.
        state.userInfo = null;
        state.isAuthenticated = false;
        state.error =
          action.error.message || 'Session expired. Please log in again.';
      });
  },
});

export const { setCredentials, logout } = authSlice.actions;

export default authSlice.reducer;
