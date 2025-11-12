
import React from 'react';

interface LoaderProps {
    fileName: string;
}

export const Loader: React.FC<LoaderProps> = ({ fileName }) => {
    return (
        <div className="text-center py-16 px-6 bg-card rounded-xl flex flex-col items-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div>
            <h2 className="text-xl font-bold text-text-primary mt-6">Analisando seus dados...</h2>
            <p className="mt-2 text-text-secondary">
                A IA está processando o arquivo <span className="font-medium text-primary">{fileName}</span>.
            </p>
            <p className="mt-1 text-sm text-gray-500">
                Isso pode levar alguns instantes, dependendo do tamanho do arquivo.
            </p>
        </div>
    );
}
