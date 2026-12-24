export type AppLanguage = 'en' | 'hi';

export const I18N: Record<
  AppLanguage,
  {
    appTitle: string;
    disclaimer: string;
    home: string;
    body3d: string;
    organs: string;
    treat: string;
    cases: string;
    insights: string;
    settings: string;
    healthCategories: string;
    watchJourney: string;
    logReading: string;
    educationalNote: string;
  }
> = {
  en: {
    appTitle: 'CarePal 3D',
    disclaimer: 'Educational simulation. Not medical advice.',
    home: 'Home',
    body3d: 'Body 3D',
    organs: 'Organs',
    treat: 'Treat',
    cases: 'Clinical Cases',
    insights: 'Insights',
    settings: 'Settings',
    healthCategories: 'Health Categories',
    watchJourney: 'Watch the pill journey',
    logReading: 'Log Reading',
    educationalNote: 'Educational 3D visualization only — not medical advice or dosing instructions.',
  },
  hi: {
    appTitle: 'CarePal 3D',
    disclaimer: 'शैक्षिक सिमुलेशन। चिकित्सीय सलाह नहीं।',
    home: 'होम',
    body3d: '3D शरीर',
    organs: 'अंग',
    treat: 'उपचार',
    cases: 'केस',
    insights: 'इनसाइट्स',
    settings: 'सेटिंग्स',
    healthCategories: 'स्वास्थ्य श्रेणियाँ',
    watchJourney: 'दवा यात्रा देखें',
    logReading: 'रीडिंग दर्ज करें',
    educationalNote: 'केवल शैक्षिक 3D विज़ुअलाइज़ेशन — चिकित्सीय सलाह या खुराक निर्देश नहीं।',
  },
};
