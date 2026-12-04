import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const explicitSocketUrl = import.meta.env.VITE_SOCKET_URL;
    const isVercelWithoutSocketHost =
      !explicitSocketUrl && window.location.hostname.endsWith('.vercel.app');

    // Vercel Serverless Functions do not maintain persistent Socket.io connections;
    // SeatSelection automatically uses REST /lock and /unlock endpoints when disconnected.
    if (isVercelWithoutSocketHost) {
      setSocket(null);
      setConnected(false);
      return undefined;
    }

    const socketUrl = explicitSocketUrl || window.location.origin;
    const client = io(socketUrl, {
      auth: { token: token || '' },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 3,
    });

    client.on('connect', () => setConnected(true));
    client.on('disconnect', () => setConnected(false));

    setSocket(client);

    return () => {
      client.disconnect();
      setConnected(false);
    };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
