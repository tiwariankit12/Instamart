import apiSlice from '../../app/apiSlice.js';

export const adminApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPlatformAnalytics: builder.query({
      query: () => '/admin/analytics',
      providesTags: ['Order', 'Product'],
    }),
    getVendorQueue: builder.query({
      query: () => '/admin/vendors/queue',
      providesTags: ['Product'],
    }),
    approveVendor: builder.mutation({
      query: ({ id, approve, reason }) => ({
        url: `/admin/vendors/${id}/approve`,
        method: 'PUT',
        body: { approve, reason },
      }),
      invalidatesTags: ['Product'],
    }),
    getDriverQueue: builder.query({
      query: () => '/admin/delivery/queue',
      providesTags: ['Order'],
    }),
    approveDriver: builder.mutation({
      query: ({ id, approve, reason }) => ({
        url: `/admin/delivery/${id}/approve`,
        method: 'PUT',
        body: { approve, reason },
      }),
      invalidatesTags: ['Order'],
    }),
    getLiveDeliveries: builder.query({
      query: () => '/admin/deliveries/live',
      providesTags: ['Order'],
    }),
    reassignDriver: builder.mutation({
      query: ({ id, driverId }) => ({
        url: `/admin/orders/${id}/reassign`,
        method: 'PUT',
        body: { driverId },
      }),
      invalidatesTags: ['Order'],
    }),
    getDisputes: builder.query({
      query: () => '/admin/disputes',
      providesTags: ['Order'],
    }),
    resolveDispute: builder.mutation({
      query: ({ id, action, adminNotes }) => ({
        url: `/admin/disputes/${id}/resolve`,
        method: 'PUT',
        body: { action, adminNotes },
      }),
      invalidatesTags: ['Order', 'Product'],
    }),
    getUsersList: builder.query({
      query: (params) => ({
        url: '/admin/users',
        params,
      }),
      providesTags: ['Order'],
    }),
    moderateUserStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/admin/users/${id}/status`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: ['Order'],
    }),
  }),
});

export const {
  useGetPlatformAnalyticsQuery,
  useGetVendorQueueQuery,
  useApproveVendorMutation,
  useGetDriverQueueQuery,
  useApproveDriverMutation,
  useGetLiveDeliveriesQuery,
  useReassignDriverMutation,
  useGetDisputesQuery,
  useResolveDisputeMutation,
  useGetUsersListQuery,
  useModerateUserStatusMutation,
} = adminApiSlice;
