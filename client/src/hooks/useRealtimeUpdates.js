import { useState, useEffect, useRef, useCallback } from 'react';
import socketService from '../services/socket';

const useRealtimeUpdates = (deliveryId, enabled = true) => {
  const [isConnected, setIsConnected] = useState(false);
  const [locationUpdate, setLocationUpdate] = useState(null);
  const [error, setError] = useState(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  
  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  // Connect to socket
  const connect = useCallback(() => {
    if (socketRef.current) return socketRef.current;
    
    socketRef.current = socketService.connect();
    
    socketRef.current.on('connect', () => {
      console.log('Connected to real-time updates');
      setIsConnected(true);
      setError(null);
      reconnectAttemptsRef.current = 0;
    });
    
    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from real-time updates');
      setIsConnected(false);
    });
    
    socketRef.current.on('connect_error', (err) => {
      console.error('Connection error:', err);
      setError('Failed to connect to real-time updates');
      setIsConnected(false);
    });
    
    return socketRef.current;
  }, []);

  // Disconnect from socket
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketService.disconnect();
      socketRef.current = null;
      setIsConnected(false);
      setIsSubscribed(false);
    }
  }, []);

  // Subscribe to delivery updates
  const subscribeToDelivery = useCallback((deliveryId) => {
    if (!socketRef.current || !isConnected) {
      console.warn('Socket not connected, cannot subscribe to delivery');
      return;
    }

    if (deliveryId) {
      socketService.joinDeliveryRoom(deliveryId);
      setIsSubscribed(true);
      console.log(`Subscribed to delivery: ${deliveryId}`);
    }
  }, [isConnected]);

  // Unsubscribe from delivery updates
  const unsubscribeFromDelivery = useCallback((deliveryId) => {
    if (socketRef.current && deliveryId) {
      socketService.leaveDeliveryRoom(deliveryId);
      setIsSubscribed(false);
      console.log(`Unsubscribed from delivery: ${deliveryId}`);
    }
  }, []);

  // Handle location updates
  const handleLocationUpdate = useCallback((data) => {
    console.log('Received location update:', data);
    setLocationUpdate(data);
  }, []);

  // Set up location update listener
  useEffect(() => {
    if (socketRef.current) {
      socketService.onLocationUpdate(handleLocationUpdate);
      
      return () => {
        socketService.offLocationUpdate(handleLocationUpdate);
      };
    }
  }, [handleLocationUpdate]);

  // Auto-reconnect logic
  const attemptReconnect = useCallback(() => {
    if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
      setError('Max reconnection attempts reached');
      return;
    }

    reconnectAttemptsRef.current++;
    console.log(`Attempting to reconnect (${reconnectAttemptsRef.current}/${maxReconnectAttempts})`);
    
    reconnectTimeoutRef.current = setTimeout(() => {
      connect();
    }, Math.pow(2, reconnectAttemptsRef.current) * 1000); // Exponential backoff
  }, [connect]);

  // Handle connection state changes
  useEffect(() => {
    if (!isConnected && enabled && reconnectAttemptsRef.current < maxReconnectAttempts) {
      attemptReconnect();
    }
  }, [isConnected, enabled, attemptReconnect]);

  // Cleanup reconnect timeout
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  // Connect when enabled
  useEffect(() => {
    if (enabled && !socketRef.current) {
      connect();
    } else if (!enabled && socketRef.current) {
      disconnect();
    }
  }, [enabled, connect, disconnect]);

  // Subscribe/unsubscribe when deliveryId changes
  useEffect(() => {
    if (enabled && isConnected && deliveryId) {
      subscribeToDelivery(deliveryId);
    } else if (deliveryId) {
      unsubscribeFromDelivery(deliveryId);
    }
  }, [enabled, isConnected, deliveryId, subscribeToDelivery, unsubscribeFromDelivery]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (deliveryId) {
        unsubscribeFromDelivery(deliveryId);
      }
      disconnect();
    };
  }, [deliveryId, unsubscribeFromDelivery, disconnect]);

  // Manual reconnect
  const reconnect = useCallback(() => {
    disconnect();
    reconnectAttemptsRef.current = 0;
    setError(null);
    connect();
  }, [disconnect, connect]);

  // Get connection status
  const getConnectionStatus = useCallback(() => {
    return {
      isConnected,
      isSubscribed,
      error,
      reconnectAttempts: reconnectAttemptsRef.current
    };
  }, [isConnected, isSubscribed, error]);

  return {
    isConnected,
    isSubscribed,
    locationUpdate,
    error,
    connect,
    disconnect,
    subscribeToDelivery,
    unsubscribeFromDelivery,
    reconnect,
    getConnectionStatus
  };
};

export default useRealtimeUpdates;
