import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const DEFAULT_SETTINGS = {
  businessName: 'JAUNPUR SOUL',
  tagline: 'Experience the Soul of the Himalayas.',
  contactPhone: '+91 9410505636',
  whatsappNumber: '919410505636',
  emailAddress: 'bookings@jaunpursoul.com',
  address: 'Miriyagaon, Nainbagh, Jaunpur, Tehri Garhwal, Uttarakhand, India',
  checkInTime: '12:00 PM',
  checkOutTime: '10:00 AM',
  gstEnabled: true,
  gstRatePercent: 12,
  currencySymbol: '₹',
  advancePaymentPct: 30,
  cancellationPolicy:
    'Free cancellation up to 7 days before check-in. 50% refund between 3–7 days prior. No refund within 72 hours.',
  facebookUrl: 'https://facebook.com',
  instagramUrl: 'https://instagram.com',
};

const SettingsContext = createContext({ settings: DEFAULT_SETTINGS, reloadSettings: () => {} });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const reloadSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      if (data?.data) setSettings({ ...DEFAULT_SETTINGS, ...data.data });
    } catch (_) {}
  };

  useEffect(() => {
    reloadSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, reloadSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
