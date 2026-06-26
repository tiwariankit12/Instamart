import apiSlice from '../../app/apiSlice.js';

export const vendorApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getVendorProfile: builder.query({
      query: () => '/vendor/profile',
      providesTags: ['Product'],
    }),
    updateVendorProfile: builder.mutation({
      query: (formData) => ({
        url: '/vendor/profile',
        method: 'PUT',
        body: formData, // FormData contains file uploads for banner/logo
      }),
      invalidatesTags: ['Product'],
    }),
    getVendorOrders: builder.query({
      query: (params) => ({
        url: '/vendor/orders',
        params,
      }),
      providesTags: ['Order'],
    }),
    getVendorAnalytics: builder.query({
      query: () => '/vendor/analytics',
      providesTags: ['Order', 'Product'],
    }),
    requestPayout: builder.mutation({
      query: () => ({
        url: '/vendor/payouts',
        method: 'POST',
      }),
      invalidatesTags: ['Order'],
    }),
  }),
});

export const {
  useGetVendorProfileQuery,
  useUpdateVendorProfileMutation,
  useGetVendorOrdersQuery,
  useGetVendorAnalyticsQuery,
  useRequestPayoutMutation,
} = vendorApiSlice;
