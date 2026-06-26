import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice.js';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const user = useSelector(selectCurrentUser);

  useEffect(() => {
    // Connect to server (proxied in Vite config)
    const newSocket = io({
      autoConnect: true,
      reconnectionAttempts: 5,
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  // Sync user room when user details update
  useEffect(() => {
    if (socket && user) {
      socket.emit('join_user_room', user.id);
      
      if (user.role === 'Admin') {
        socket.emit('join_admin_feed');
      }
    }
  }, [socket, user]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};
