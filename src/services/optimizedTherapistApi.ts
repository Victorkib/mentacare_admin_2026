import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout } from '../features/auth/authSlice';

export interface Education {
  degree: string;
  institution: string;
  year: string;
}

export interface Certification {
  name: string;
  issuer: string;
  year: string;
}

export interface NotificationSettings {
  appointments: boolean;
  email: boolean;
  marketing: boolean;
  messages: boolean;
  push: boolean;
  reminders: boolean;
  updates: boolean;
}

export interface Availability {
  monday?: string[];
  tuesday?: string[];
  wednesday?: string[];
  thursday?: string[];
  friday?: string[];
  saturday?: string[];
  sunday?: string[];
}

export interface Therapist {
  id: string;
  uid: string;
  name: string;
  email: string;
  title?: string;
  specialization: string;
  bio?: string;
  experience: number;
  isVerified: boolean;
  isProfileComplete: boolean;
  role: string;
  availability: Availability;
  education: Education[];
  certifications: Certification[];
  notificationSettings: NotificationSettings;
  assignedPatientsCount?: number;
  assignedPatientsInfo?: Array<{
    id: string;
    name: string;
    email: string;
    phone?: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
  lastAvailabilityUpdate?: string;
}

export interface TherapistsResponse {
  therapists: Therapist[];
  hasMore: boolean;
  lastDocId: string | null;
  total: number;
}

export interface TherapistsSummary {
  total: number;
  verified: number;
  unverified: number;
  profileComplete: number;
  profileIncomplete: number;
  totalPatients: number;
  averagePatients: number;
  averageExperience: number;
  specializationBreakdown: Record<string, number>;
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

export const therapistApi = createApi({
  reducerPath: 'therapistApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Therapist', 'TherapistSummary', 'Specializations'],
  endpoints: (builder) => ({
    // Get therapists with advanced filtering and pagination
    getTherapists: builder.query<
      TherapistsResponse,
      {
        pageSize?: number;
        lastDocId?: string | null;
        keyword?: string;
        specialization?: string;
        isVerified?: string;
        isProfileComplete?: string;
        experience?: string;
      }
    >({
      query: (params) => ({
        url: '/therapists',
        params: {
          ...params,
          pageSize: params.pageSize || 15,
        },
      }),
      providesTags: ['Therapist'],
      keepUnusedDataFor: 300, // 5 minutes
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
            therapists: [
              ...(currentCache?.therapists || []),
              ...newItems.therapists,
            ],
          };
        }
        return newItems;
      },
      forceRefetch({ currentArg, previousArg }) {
        return (
          currentArg?.keyword !== previousArg?.keyword ||
          currentArg?.specialization !== previousArg?.specialization ||
          currentArg?.isVerified !== previousArg?.isVerified ||
          currentArg?.isProfileComplete !== previousArg?.isProfileComplete ||
          currentArg?.experience !== previousArg?.experience
        );
      },
      transformResponse: (response: {
        success: boolean;
        data: TherapistsResponse;
      }) => response.data,
    }),

    // Get therapists summary
    getTherapistsSummary: builder.query<TherapistsSummary, void>({
      query: () => '/therapists/summary',
      providesTags: ['TherapistSummary'],
      keepUnusedDataFor: 600, // 10 minutes for summary
      transformResponse: (response: {
        success: boolean;
        data: TherapistsSummary;
      }) => response.data,
    }),

    // Get therapist specializations
    getTherapistSpecializations: builder.query<string[], void>({
      query: () => '/therapists/specializations',
      providesTags: ['Specializations'],
      keepUnusedDataFor: 1800, // 30 minutes for specializations
      transformResponse: (response: { success: boolean; data: string[] }) =>
        response.data,
    }),

    // Get therapist by ID
    getTherapistById: builder.query<Therapist, string>({
      query: (id) => `/therapists/${id}`,
      providesTags: (result, error, id) => [{ type: 'Therapist', id }],
      keepUnusedDataFor: 300,
      transformResponse: (response: { success: boolean; data: Therapist }) =>
        response.data,
    }),

    // Create therapist
    createTherapist: builder.mutation<
      { success: boolean; message: string; data: Therapist },
      Partial<Therapist>
    >({
      query: (therapistData) => ({
        url: '/therapists',
        method: 'POST',
        body: therapistData,
      }),
      invalidatesTags: ['Therapist', 'TherapistSummary', 'Specializations'],
    }),

    // Update therapist
    updateTherapist: builder.mutation<
      { success: boolean; message: string },
      { id: string } & Partial<Therapist>
    >({
      query: ({ id, ...patch }) => ({
        url: `/therapists/${id}`,
        method: 'PUT',
        body: patch,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Therapist', id },
        'TherapistSummary',
        'Specializations',
      ],
      async onQueryStarted({ id, ...patch }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          therapistApi.util.updateQueryData('getTherapistById', id, (draft) => {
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

    // Delete therapist
    deleteTherapist: builder.mutation<
      { success: boolean; message: string },
      string
    >({
      query: (id) => ({
        url: `/therapists/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Therapist', 'TherapistSummary', 'Specializations'],
    }),

    // Assign patients to therapist
    assignPatientsToTherapist: builder.mutation<
      { success: boolean; message: string; assignedCount: number },
      {
        therapistId: string;
        patientIds: string[];
      }
    >({
      query: ({ therapistId, patientIds }) => ({
        url: `/therapists/${therapistId}/assign-patients`,
        method: 'PUT',
        body: { patientIds },
      }),
      invalidatesTags: (result, error, { therapistId }) => [
        { type: 'Therapist', id: therapistId },
        'TherapistSummary',
      ],
    }),

    // Update therapist availability
    updateTherapistAvailability: builder.mutation<
      { success: boolean; message: string },
      {
        therapistId: string;
        availability: Availability;
      }
    >({
      query: ({ therapistId, availability }) => ({
        url: `/therapists/${therapistId}/availability`,
        method: 'PUT',
        body: { availability },
      }),
      invalidatesTags: (result, error, { therapistId }) => [
        { type: 'Therapist', id: therapistId },
      ],
    }),

    // Batch update therapists
    batchUpdateTherapists: builder.mutation<
      { success: boolean; message: string },
      {
        therapistIds: string[];
        updateData: Partial<Therapist>;
      }
    >({
      query: ({ therapistIds, updateData }) => ({
        url: '/therapists/batch-update',
        method: 'PUT',
        body: { therapistIds, updateData },
      }),
      invalidatesTags: ['Therapist', 'TherapistSummary'],
    }),
  }),
});

// Export hooks for usage in functional components
export const {
  useGetTherapistsQuery,
  useGetTherapistsSummaryQuery,
  useGetTherapistSpecializationsQuery,
  useGetTherapistByIdQuery,
  useCreateTherapistMutation,
  useUpdateTherapistMutation,
  useDeleteTherapistMutation,
  useAssignPatientsToTherapistMutation,
  useUpdateTherapistAvailabilityMutation,
  useBatchUpdateTherapistsMutation,
} = therapistApi;
