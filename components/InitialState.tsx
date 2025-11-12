
import React from 'react';

export const InitialState: React.FC = () => {
    return (
        <div className="text-center py-16 px-6 bg-card rounded-xl">
            <h2 className="text-2xl font-bold text-text-primary">Bem-vindo ao Painel de Análise Inteligente</h2>
            <p className="mt-4 max-w-2xl mx-auto text-text-secondary">
                Para começar, carregue um arquivo de log do seu processo de RPA. Nossa IA analisará o conteúdo e gerará automaticamente um dashboard visual com KPIs e gráficos para insights rápidos.
            </p>
        </div>
    );
};
