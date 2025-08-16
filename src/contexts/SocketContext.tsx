import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  joinAuction: (auctionId: string) => void;
  leaveAuction: (auctionId: string) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: ReactNode;
}

export function SocketProvider({ children }: SocketProviderProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('token');
      if (token) {
        const socketInstance = io(window.location.origin, {
          auth: { token },
          transports: ['websocket', 'polling']
        });

        socketInstance.on('connect', () => {
          console.log('Connected to server');
          setConnected(true);
        });

        socketInstance.on('disconnect', () => {
          console.log('Disconnected from server');
          setConnected(false);
        });

        // Global notification handler
        socketInstance.on('notification', (notification) => {
          const { type, title, message } = notification;
          
          switch (type) {
            case 'bid':
              toast.success(message, { icon: '💰' });
              break;
            case 'outbid':
              toast.error(message, { icon: '🔨' });
              break;
            case 'win':
              toast.success(message, { icon: '🎉' });
              break;
            case 'lose':
              toast.error(message, { icon: '😞' });
              break;
            case 'auction_start':
              toast.success(message, { icon: '🚀' });
              break;
            case 'auction_end':
              toast.info(message, { icon: '⏰' });
              break;
            case 'counter_offer':
              toast.info(message, { icon: '💬' });
              break;
            default:
              toast.info(message);
          }
        });

        socketInstance.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
          toast.error('Connection failed. Some features may not work properly.');
        });

        setSocket(socketInstance);

        return () => {
          socketInstance.disconnect();
          setSocket(null);
          setConnected(false);
        };
      }
    }
  }, [user]);

  const joinAuction = (auctionId: string) => {
    if (socket) {
      socket.emit('join_auction', auctionId);
    }
  };

  const leaveAuction = (auctionId: string) => {
    if (socket) {
      socket.emit('leave_auction', auctionId);
    }
  };

  const contextValue: SocketContextType = {
    socket,
    connected,
    joinAuction,
    leaveAuction,
  };

  return (
    <SocketContext.Provider value={contextValue}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}