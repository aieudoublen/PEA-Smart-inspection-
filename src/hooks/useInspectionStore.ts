import { useState, useEffect, useCallback } from 'react';
import { InspectionRequest } from '../types';

const STORAGE_KEY = 'pea_inspection_requests';
const UPDATE_EVENT = 'inspection_store_update';

export function useInspectionStore() {
  const [requests, setRequests] = useState<InspectionRequest[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  const broadcastUpdate = (newRequests: InspectionRequest[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newRequests));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: newRequests }));
  };

  useEffect(() => {
    const handleUpdate = (e: CustomEvent) => {
      setRequests(e.detail);
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        setRequests(JSON.parse(e.newValue));
      }
    };

    window.addEventListener(UPDATE_EVENT as any, handleUpdate as any);
    window.addEventListener('storage', handleStorage);
    
    return () => {
      window.removeEventListener(UPDATE_EVENT as any, handleUpdate as any);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const addRequest = useCallback((request: InspectionRequest) => {
    setRequests(prev => {
      const newRequests = [request, ...prev];
      broadcastUpdate(newRequests);
      return newRequests;
    });
  }, []);

  const updateRequestStatus = useCallback((id: string, status: InspectionRequest['status'], notes?: string) => {
    setRequests(prev => {
      const newRequests = prev.map(req => 
        req.id === id ? { ...req, status, officerNotes: notes } : req
      );
      broadcastUpdate(newRequests);
      return newRequests;
    });
  }, []);

  const updateRequest = useCallback((updatedRequest: InspectionRequest) => {
    setRequests(prev => {
      const newRequests = prev.map(req => 
        req.id === updatedRequest.id ? updatedRequest : req
      );
      broadcastUpdate(newRequests);
      return newRequests;
    });
  }, []);

  const getRequest = useCallback((id: string) => requests.find(r => r.id === id), [requests]);

  return { requests, addRequest, updateRequestStatus, getRequest, updateRequest };
}
