import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { setCredentials, logout } from '../features/auth/authSlice';

export interface Patient {
  id: string;
  uid?: string;
  name: string;
  email: string;
  phone?: string;
  age?: number;
  gender?: string;
  concerns?: string;
  emergencyContact?: string;
  isProfileComplete: boolean;
  assigned_therapist?: string;
  assigned_therapist_info?: {
    full_name: string;
    email: string;
  };
  flags?: string[];
  documents?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PatientsResponse {
  patients: Patient[];
  hasMore: boolean;
  lastDocId: string | null;
}

export interface PatientsSummary {
  total: number;
  complete: number;
  incomplete: number;
  flagged: number;
}

const baseQuery = fetchBaseQuery({
  baseUrl: 'http://localhost:5000/api',
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    headers.set('Content-Type', 'application/json');
    return headers;
  },
});

const baseQueryWithReauth = async (args: any, api: any, extraOptions: any) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshResult = await baseQuery('/auth/refresh', api, extraOptions);
    if (refreshResult.data) {
      result = await baseQuery(args, api, extraOptions);
    } else {
      api.dispatch(logout());
    }
  }
  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Admin',
    'Patient',
    'Therapist',
    'Session',
    'PatientSummary',
    'TherapistSummary',
  ],
  endpoints: (builder) => ({
    // Authentication Endpoints (optimized caching)
    loginAdmin: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch (error) {
          // Error handled by extraReducers in authSlice
        }
      },
    }),
    logoutAdmin: builder.mutation({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(logout());
        } catch (error) {
          // Error handled by extraReducers in authSlice
        }
      },
    }),
    refreshToken: builder.mutation({
      query: () => ({
        url: '/auth/refresh',
        method: 'POST',
      }),
    }),
    getMe: builder.query({
      query: () => '/auth/me',
      providesTags: ['Admin'],
      keepUnusedDataFor: 600, // 10 minutes
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch (error) {
          dispatch(logout());
        }
      },
    }),

    // Admin Management Endpoints (optimized)
    registerAdmin: builder.mutation({
      query: (adminData) => ({
        url: '/admins',
        method: 'POST',
        body: adminData,
      }),
      invalidatesTags: ['Admin'],
    }),
    getAdmins: builder.query({
      query: (params = {}) => ({
        url: '/admins',
        params: {
          pageSize: params.pageSize || 10,
          lastDocId: params.lastDocId,
          keyword: params.keyword,
        },
      }),
      providesTags: ['Admin'],
      keepUnusedDataFor: 300,
    }),
    getAdminById: builder.query({
      query: (id) => `/admins/${id}`,
      providesTags: (result, error, id) => [{ type: 'Admin', id }],
      keepUnusedDataFor: 300,
    }),
    updateAdmin: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admins/${id}`,
        method: 'PUT',
        body: patch,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Admin', id }],
      async onQueryStarted({ id, ...patch }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          api.util.updateQueryData('getAdminById', id, (draft) => {
            Object.assign(draft, patch);
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
    }),
    deleteAdmin: builder.mutation({
      query: (id) => ({
        url: `/admins/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Admin'],
    }),

    // Patient Management Endpoints (heavily optimized)
    getPatients: builder.query<
      PatientsResponse,
      {
        pageSize?: number;
        lastDocId?: string | null;
        keyword?: string;
        profileComplete?: string;
        therapistId?: string;
      }
    >({
      query: (params) => ({
        url: '/patients',
        params: {
          ...params,
          pageSize: params.pageSize || 10,
        },
      }),
      providesTags: ['Patient'],
      keepUnusedDataFor: 300,
      // Merge pages for infinite scroll
      serializeQueryArgs: ({ queryArgs }) => {
        const { lastDocId, ...otherArgs } = queryArgs;
        return otherArgs;
      },
      merge: (currentCache, newItems, { arg }) => {
        if (arg.lastDocId) {
          // Append new items for pagination
          return {
            ...newItems,
            patients: [...(currentCache?.patients || []), ...newItems.patients],
          };
        }
        return newItems;
      },
      forceRefetch({ currentArg, previousArg }) {
        return (
          currentArg?.keyword !== previousArg?.keyword ||
          currentArg?.profileComplete !== previousArg?.profileComplete ||
          currentArg?.therapistId !== previousArg?.therapistId
        );
      },
    }),

    getPatientsSummary: builder.query<PatientsSummary, void>({
      query: () => '/patients/summary',
      providesTags: ['PatientsSummary'],
      keepUnusedDataFor: 600, // 10 minutes for summary
    }),

    getPatientById: builder.query({
      query: (id) => `/patients/${id}`,
      providesTags: (result, error, id) => [{ type: 'Patient', id }],
      keepUnusedDataFor: 300,
    }),

    createPatient: builder.mutation({
      query: (patientData) => ({
        url: '/patients',
        method: 'POST',
        body: {
          name: patientData.name || patientData.full_name,
          email: patientData.email,
          age: patientData.age,
          gender: patientData.gender,
          concerns: patientData.concerns,
          emergencyContact: patientData.emergencyContact,
        },
      }),
      invalidatesTags: ['Patient', 'PatientsSummary'],
    }),

    updatePatient: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/patients/${id}`,
        method: 'PUT',
        body: {
          name: patch.name || patch.full_name,
          email: patch.email,
          age: patch.age,
          gender: patch.gender,
          concerns: patch.concerns,
          emergencyContact: patch.emergencyContact,
          assigned_therapist: patch.assigned_therapist,
          flags: patch.flags,
          documents: patch.documents,
        },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Patient', id },
        'PatientsSummary',
      ],
      async onQueryStarted({ id, ...patch }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          api.util.updateQueryData('getPatientById', id, (draft) => {
            Object.assign(draft, patch);
            if (patch.name) draft.full_name = patch.name;
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
    }),

    deletePatient: builder.mutation<
      { success: boolean; message: string },
      string
    >({
      query: (id) => ({
        url: `/patients/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Patient', 'PatientsSummary'],
    }),

    assignTherapistToPatient: builder.mutation<
      { success: boolean; message: string },
      {
        patientId: string;
        therapistId: string;
      }
    >({
      query: ({ patientId, therapistId }) => ({
        url: `/patients/${patientId}/assign-therapist`,
        method: 'POST',
        body: { therapistId },
      }),
      invalidatesTags: (result, error, { patientId }) => [
        { type: 'Patient', id: patientId },
        'PatientsSummary',
        'TherapistSummary',
      ],
    }),

    flagPatient: builder.mutation<
      { success: boolean; message: string },
      {
        patientId: string;
        flag: string;
      }
    >({
      query: ({ patientId, flag }) => ({
        url: `/patients/${patientId}/flag`,
        method: 'POST',
        body: { flag },
      }),
      invalidatesTags: (result, error, { patientId }) => [
        { type: 'Patient', id: patientId },
        'PatientsSummary',
      ],
    }),

    uploadPatientDocument: builder.mutation({
      query: ({ patientId, documentUrl }) => ({
        url: `/patients/${patientId}/documents`,
        method: 'PUT',
        body: { documentUrl },
      }),
      invalidatesTags: (result, error, { patientId }) => [
        { type: 'Patient', id: patientId },
      ],
    }),

    // Therapist Management Endpoints (optimized)
    getTherapists: builder.query({
      query: (params = {}) => ({
        url: '/therapists',
        params: {
          pageSize: params.pageSize || 10,
          lastDocId: params.lastDocId,
          keyword: params.keyword,
          specialty: params.specialty,
        },
      }),
      providesTags: ['Therapist'],
      keepUnusedDataFor: 300,
    }),

    getTherapistsSummary: builder.query({
      query: () => '/therapists/summary',
      providesTags: ['TherapistSummary'],
      keepUnusedDataFor: 600,
    }),

    getTherapistById: builder.query({
      query: (id) => `/therapists/${id}`,
      providesTags: (result, error, id) => [{ type: 'Therapist', id }],
      keepUnusedDataFor: 300,
    }),

    createTherapist: builder.mutation({
      query: (therapistData) => ({
        url: '/therapists',
        method: 'POST',
        body: therapistData,
      }),
      invalidatesTags: ['Therapist', 'TherapistSummary'],
    }),

    updateTherapist: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/therapists/${id}`,
        method: 'PUT',
        body: patch,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Therapist', id },
        'TherapistSummary',
      ],
    }),

    deleteTherapist: builder.mutation({
      query: (id) => ({
        url: `/therapists/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Therapist', 'TherapistSummary', 'Patient'],
    }),

    assignPatientsToTherapist: builder.mutation({
      query: ({ therapistId, patientIds }) => ({
        url: `/therapists/${therapistId}/assign-patients`,
        method: 'PUT',
        body: { patientIds },
      }),
      invalidatesTags: (result, error, { therapistId }) => [
        { type: 'Therapist', id: therapistId },
        'Patient',
        'TherapistSummary',
        'PatientsSummary',
      ],
    }),

    uploadTherapistDocument: builder.mutation({
      query: ({ therapistId, documentUrl }) => ({
        url: `/therapists/${therapistId}/documents`,
        method: 'PUT',
        body: { documentUrl },
      }),
      invalidatesTags: (result, error, { therapistId }) => [
        { type: 'Therapist', id: therapistId },
      ],
    }),

    // Session Management Endpoints (optimized)
    getSessions: builder.query({
      query: (params = {}) => ({
        url: '/sessions',
        params: {
          pageSize: params.pageSize || 10,
          lastDocId: params.lastDocId,
          status: params.status,
          patientId: params.patientId,
          therapistId: params.therapistId,
        },
      }),
      providesTags: ['Session'],
      keepUnusedDataFor: 180, // 3 minutes for sessions
    }),

    getSessionById: builder.query({
      query: (id) => `/sessions/${id}`,
      providesTags: (result, error, id) => [{ type: 'Session', id }],
      keepUnusedDataFor: 180,
    }),

    createSession: builder.mutation({
      query: (sessionData) => ({
        url: '/sessions',
        method: 'POST',
        body: sessionData,
      }),
      invalidatesTags: ['Session'],
    }),

    updateSession: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/sessions/${id}`,
        method: 'PUT',
        body: patch,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Session', id }],
    }),

    deleteSession: builder.mutation({
      query: (id) => ({
        url: `/sessions/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Session'],
    }),

    attachSessionNotesAndDocuments: builder.mutation({
      query: ({ sessionId, notes, attachments }) => ({
        url: `/sessions/${sessionId}/notes-attachments`,
        method: 'PUT',
        body: { notes, attachments },
      }),
      invalidatesTags: (result, error, { sessionId }) => [
        { type: 'Session', id: sessionId },
      ],
    }),

    markSessionAttendance: builder.mutation({
      query: ({ sessionId, attended }) => ({
        url: `/sessions/${sessionId}/mark-attendance`,
        method: 'PUT',
        body: { attended },
      }),
      invalidatesTags: (result, error, { sessionId }) => [
        { type: 'Session', id: sessionId },
      ],
    }),

    updateSessionStatus: builder.mutation({
      query: ({ sessionId, status, newDatetime }) => ({
        url: `/sessions/${sessionId}/status`,
        method: 'PUT',
        body: { status, newDatetime },
      }),
      invalidatesTags: (result, error, { sessionId }) => [
        { type: 'Session', id: sessionId },
      ],
    }),
  }),
});

// Export hooks for usage in functional components
export const {
  useLoginAdminMutation,
  useLogoutAdminMutation,
  useRefreshTokenMutation,
  useGetMeQuery,
  useRegisterAdminMutation,
  useGetAdminsQuery,
  useGetAdminByIdQuery,
  useUpdateAdminMutation,
  useDeleteAdminMutation,
  useGetPatientsQuery,
  useGetPatientsSummaryQuery,
  useGetPatientByIdQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
  useDeletePatientMutation,
  useAssignTherapistToPatientMutation,
  useFlagPatientMutation,
  useUploadPatientDocumentMutation,
  useGetTherapistsQuery,
  useGetTherapistsSummaryQuery,
  useGetTherapistByIdQuery,
  useCreateTherapistMutation,
  useUpdateTherapistMutation,
  useDeleteTherapistMutation,
  useAssignPatientsToTherapistMutation,
  useUploadTherapistDocumentMutation,
  useGetSessionsQuery,
  useGetSessionByIdQuery,
  useCreateSessionMutation,
  useUpdateSessionMutation,
  useDeleteSessionMutation,
  useAttachSessionNotesAndDocumentsMutation,
  useMarkSessionAttendanceMutation,
  useUpdateSessionStatusMutation,
} = api;
