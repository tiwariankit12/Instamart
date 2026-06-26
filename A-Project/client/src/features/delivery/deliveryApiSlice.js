import apiSlice from '../../app/apiSlice.js';

export const deliveryApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    toggleAvailability: builder.mutation({
      query: (isOnline) => ({
        url: '/delivery/availability',
        method: 'PUT',
        body: { isOnline },
      }),
      invalidatesTags: ['Order'],
    }),
    updateCoordinates: builder.mutation({
      query: ({ lat, lng }) => ({
        url: '/delivery/coordinates',
        method: 'PUT',
        body: { lat, lng },
      }),
    }),
    respondAssignment: builder.mutation({
      query: ({ orderId, action }) => ({
        url: '/delivery/respond-assignment',
        method: 'POST',
        body: { orderId, action },
      }),
      invalidatesTags: ['Order'],
    }),
    getEarningsSummary: builder.query({
      query: () => '/delivery/earnings',
      providesTags: ['Order'],
    }),
  }),
});

export const {
  useToggleAvailabilityMutation,
  useUpdateCoordinatesMutation,
  useRespondAssignmentMutation,
  useGetEarningsSummaryQuery,
} = deliveryApiSlice;
