import apiSlice from '../../app/apiSlice.js';

export const reviewApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProductReviews: builder.query({
      query: (productId) => `/reviews/${productId}`,
      providesTags: (result, error, productId) => [{ type: 'Review', id: productId }],
    }),
    createReview: builder.mutation({
      query: (formData) => ({
        url: '/reviews',
        method: 'POST',
        body: formData, // FormData matches files + text fields
      }),
      invalidatesTags: (result, error, { productId }) => [
        { type: 'Review', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),
    voteReview: builder.mutation({
      query: ({ id, voteType }) => ({
        url: `/reviews/${id}/vote`,
        method: 'POST',
        body: { voteType },
      }),
      invalidatesTags: ['Review'],
    }),
    reportReview: builder.mutation({
      query: (id) => ({
        url: `/reviews/${id}/report`,
        method: 'POST',
      }),
      invalidatesTags: ['Review'],
    }),
  }),
});

export const {
  useGetProductReviewsQuery,
  useCreateReviewMutation,
  useVoteReviewMutation,
  useReportReviewMutation,
} = reviewApiSlice;
