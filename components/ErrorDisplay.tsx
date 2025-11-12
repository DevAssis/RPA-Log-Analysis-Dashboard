
import React from 'react';

interface ErrorDisplayProps {
  message: string;
  onRetry: () => void;
}

const ErrorIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
    </svg>
);

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message, onRetry }) => {
  return (
    <div className="text-center py-16 px-6 bg-card rounded-xl flex flex-col items-center border border-red-500/30">
        <ErrorIcon />
        <h2 className="text-xl font-bold text-red-400 mt-6">Ocorreu um Erro</h2>
        <p className="mt-2 max-w-2xl mx-auto text-text-secondary">
            {message}
        </p>
        <button 
            onClick={onRetry}
            className="mt-6 bg-primary text-white font-semibold px-6 py-2 rounded-lg hover:bg-primary/80 transition-colors"
        >
            Tentar Novamente
        </button>
    </div>
  );
};
