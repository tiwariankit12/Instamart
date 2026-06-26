import apiSlice from '../../app/apiSlice.js';

export const chatApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMyChats: builder.query({
      query: () => '/chat',
      providesTags: ['Chat'],
    }),
    getChatHistory: builder.query({
      query: (receiverId) => `/chat/${receiverId}`,
      providesTags: (result, error, receiverId) => [{ type: 'Chat', id: receiverId }],
    }),
    sendMessage: builder.mutation({
      query: ({ receiverId, text }) => ({
        url: '/chat',
        method: 'POST',
        body: { receiverId, text },
      }),
      invalidatesTags: (result, error, { receiverId }) => [
        { type: 'Chat', id: receiverId },
        'Chat',
      ],
    }),
  }),
});

export const {
  useGetMyChatsQuery,
  useGetChatHistoryQuery,
  useSendMessageMutation,
} = chatApiSlice;
