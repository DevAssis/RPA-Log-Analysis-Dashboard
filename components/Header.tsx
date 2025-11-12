
import React from 'react';

const BotIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
        <path d="M12 8V4H8" />
        <rect width="16" height="12" x="4" y="8" rx="2" />
        <path d="M2 14h2" />
        <path d="M20 14h2" />
        <path d="M15 13v2" />
        <path d="M9 13v2" />
    </svg>
);


export const Header: React.FC = () => {
  return (
    <header className="py-6 border-b border-gray-800">
      <div className="container mx-auto px-4 md:px-8 flex items-center gap-4">
        <BotIcon />
        <h1 className="text-2xl font-bold text-text-primary">
          RPA Log Analysis Dashboard
        </h1>
      </div>
    </header>
  );
};
