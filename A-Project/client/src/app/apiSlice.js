import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { setCredentials, logout } from '../features/auth/authSlice.js';

const baseQuery = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.token;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);
  
  // If the backend returns 401 Unauthorized, access token might be expired. Try to refresh.
  if (result.error && result.error.status === 401) {
    if (result.error.data && result.error.data.message === 'JWT Token Expired') {
      // Trigger a silent POST request to refresh token endpoint
      const refreshResult = await baseQuery({ url: '/auth/refresh', method: 'POST' }, api, extraOptions);
      
      if (refreshResult.data && refreshResult.data.success) {
        // Dispatched new token into store credentials
        api.dispatch(setCredentials({ token: refreshResult.data.token, user: getState().auth.user }));
        
        // Retry the original query
        result = await baseQuery(args, api, extraOptions);
      } else {
        // Refresh token expired too, log user out
        api.dispatch(logout());
      }
    } else {
      // Normal unauthorized (e.g. invalid password or account suspended)
      api.dispatch(logout());
    }
  }
  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Product', 'Cart', 'Order', 'Review', 'Notification', 'Chat'],
  endpoints: () => ({}),
});
export default apiSlice;
