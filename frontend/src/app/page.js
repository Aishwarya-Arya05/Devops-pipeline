'use client';

import dynamic from 'next/dynamic';

// Dynamically import the main App component with SSR disabled
// to guarantee complete client-side stability for state stores and localStorages
const App = dynamic(() => import('../App'), { ssr: false });

export default function Home() {
  return <App />;
}
