import { useState, useEffect } from 'react';

const OFFICER_STORAGE_KEY = 'pea_officers';

export interface Officer {
  code: string;
  password?: string;
  role: 'admin' | 'officer';
}

const DEFAULT_OFFICERS: Officer[] = [
  { code: '508031', role: 'officer' },
  { code: '511653', role: 'officer' },
  { code: '507522', role: 'officer' },
  { code: '508031511653', password: 'Ron&Aieu@2026**', role: 'admin' }
];

export function useOfficerStore() {
  const [officers, setOfficers] = useState<Officer[]>(() => {
    const stored = localStorage.getItem(OFFICER_STORAGE_KEY);
    let parsedOfficers: Officer[] = stored ? JSON.parse(stored) : DEFAULT_OFFICERS;
    
    // Always enforce default admin credentials to ensure password updates are applied
    const defaultAdmin = DEFAULT_OFFICERS.find(o => o.role === 'admin');
    if (defaultAdmin) {
      // Remove any existing admin with same code to avoid duplicates/stale data
      parsedOfficers = parsedOfficers.filter(o => o.code !== defaultAdmin.code);
      // Add the default admin with current credentials
      parsedOfficers.push(defaultAdmin);
    }
    
    return parsedOfficers;
  });

  useEffect(() => {
    localStorage.setItem(OFFICER_STORAGE_KEY, JSON.stringify(officers));
  }, [officers]);

  const addOfficer = (code: string) => {
    if (officers.some(o => o.code === code)) return;
    setOfficers([...officers, { code, role: 'officer' }]);
  };

  const removeOfficer = (code: string) => {
    // Prevent removing the admin
    if (code === '508031511653') return;
    setOfficers(officers.filter(o => o.code !== code));
  };

  const validateOfficer = (code: string, password?: string) => {
    const officer = officers.find(o => o.code === code);
    if (!officer) return false;
    
    if (officer.role === 'admin') {
      return officer.password === password;
    }
    
    // For regular officers, we currently only check if the code exists
    // If we want to enforce passwords for them later, we can add logic here
    return true;
  };

  const getOfficerRole = (code: string) => {
     return officers.find(o => o.code === code)?.role;
  }

  return { officers, addOfficer, removeOfficer, validateOfficer, getOfficerRole };
}
