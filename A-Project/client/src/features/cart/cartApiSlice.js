import apiSlice from '../../app/apiSlice.js';

export const cartApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCart: builder.query({
      query: () => '/cart',
      providesTags: ['Cart'],
    }),
    addToCart: builder.mutation({
      query: (payload) => ({
        url: '/cart',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Cart'],
    }),
    syncCart: builder.mutation({
      query: (payload) => ({
        url: '/cart/sync',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Cart'],
    }),
    removeFromCart: builder.mutation({
      query: ({ productId, variant }) => ({
        url: `/cart/${productId}`,
        method: 'DELETE',
        params: { variant: variant ? JSON.stringify(variant) : undefined },
      }),
      invalidatesTags: ['Cart'],
    }),
    clearCart: builder.mutation({
      query: () => ({
        url: '/cart',
        method: 'DELETE',
      }),
      invalidatesTags: ['Cart'],
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddToCartMutation,
  useSyncCartMutation,
  useRemoveFromCartMutation,
  useClearCartMutation,
} = cartApiSlice;
