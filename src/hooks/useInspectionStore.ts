import { useState, useEffect, useCallback } from 'react';
import { InspectionRequest } from '../types';

const STORAGE_KEY = 'pea_inspection_requests';

export function useInspectionStore() {
  const [requests, setRequests] = useState<InspectionRequest[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  }, [requests]);

  const addRequest = useCallback((request: InspectionRequest) => {
    setRequests(prev => [request, ...prev]);
  }, []);

  const updateRequest = useCallback((updatedRequest: InspectionRequest) => {
    setRequests(prev => prev.map(req => req.id === updatedRequest.id ? updatedRequest : req));
  }, []);

  const getRequest = useCallback((id: string) => requests.find(r => r.id === id), [requests]);

  return { requests, addRequest, updateRequest, getRequest };
}
