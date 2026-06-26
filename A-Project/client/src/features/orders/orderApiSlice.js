import apiSlice from '../../app/apiSlice.js';

export const orderApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    checkout: builder.mutation({
      query: (payload) => ({
        url: '/orders/checkout',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Cart', 'Order'],
    }),
    verifyPayment: builder.mutation({
      query: (payload) => ({
        url: '/orders/verify-payment',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Cart', 'Order'],
    }),
    getMyOrders: builder.query({
      query: (params) => ({
        url: '/orders/my-orders',
        params,
      }),
      providesTags: ['Order'],
    }),
    getOrderById: builder.query({
      query: (id) => `/orders/${id}`,
      providesTags: (result, error, id) => [{ type: 'Order', id }],
    }),
    updateOrderStatus: builder.mutation({
      query: ({ id, status, note, otp, failReason }) => ({
        url: `/orders/${id}/status`,
        method: 'PUT',
        body: { status, note, otp, failReason },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Order', id },
        'Order',
        'Cart', // In case order cancel returns items
      ],
    }),
    requestReturn: builder.mutation({
      query: ({ id, reason, photoUrl }) => ({
        url: `/orders/${id}/return`,
        method: 'POST',
        body: { reason, photoUrl },
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Order', id }, 'Order'],
    }),
  }),
});

export const {
  useCheckoutMutation,
  useVerifyPaymentMutation,
  useGetMyOrdersQuery,
  useGetOrderByIdQuery,
  useUpdateOrderStatusMutation,
  useRequestReturnMutation,
} = orderApiSlice;
