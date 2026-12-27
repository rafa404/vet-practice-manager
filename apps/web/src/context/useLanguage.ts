import {createContext, useContext} from 'react';
export type Language = 'en' | 'bn';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

export const translations: Record<Language, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard',
    customers: 'Customers',
    patients: 'Patients',
    records: 'Records',
    prescriptions: 'Prescriptions',
    workflow: 'Workflow',
    products: 'Products',
    invoices: 'Invoices',
    roles: 'Roles',
    masterData: 'Master Data',
    settings: 'Settings',
    logout: 'Logout',
    more: 'More',
    clinicName: 'Fern Paw',
    admin: 'Admin',
    languageToggle: 'Change Language',
  },
  bn: {
    dashboard: 'ড্যাশবোর্ড',
    customers: 'গ্রাহকগণ',
    patients: 'রোগীগণ',
    records: 'রেকর্ডস',
    prescriptions: 'প্রেসক্রিপশন',
    workflow: 'ওয়ার্কফ্লো',
    products: 'পণ্যসমূহ',
    invoices: 'ইনভয়েস',
    roles: 'রোলস',
    masterData: 'মাস্টার ডাটা',
    settings: 'সেটিংস',
    logout: 'লগআউট',
    more: 'আরও',
    clinicName: 'পেট তানিয়া',
    admin: 'অ্যাডমিন',
    languageToggle: 'ভাষা পরিবর্তন',
  },
};


export const LanguageContext = createContext<LanguageContextType | undefined>(undefined);
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
