
import React, { useState, useCallback } from 'react';
import { FileUpload } from './components/FileUpload';
import { generateDashboardData } from './services/geminiService';
import { type DashboardData, type AnalysisResult } from './types';
import { Header } from './components/Header';
import { InitialState } from './components/InitialState';
import { Loader } from './components/Loader';
import { ErrorDisplay } from './components/ErrorDisplay';
import { ComparativeView } from './components/ComparativeView';

const App: React.FC = () => {
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>('');


  const handleFileSelect = useCallback(async (files: File[]) => {
    setIsLoading(true);
    setAnalysisHistory([]);
    setError(null);
    
    const newHistory: AnalysisResult[] = [];

    try {
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            setProcessingStatus(`Processando ${i + 1} de ${files.length}: ${file.name}`);
            const content = await readFileContent(file);
            const data = await generateDashboardData(content);
            newHistory.push({
                id: `${file.name}-${new Date().toISOString()}`,
                fileName: file.name,
                analysisDate: new Date().toISOString(),
                data: data,
            });
        }
      setAnalysisHistory(newHistory);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred. Please check the console.');
    } finally {
      setIsLoading(false);
      setProcessingStatus('');
    }
  }, []);

  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsText(file);
    });
  };
  
  const resetState = () => {
    setAnalysisHistory([]);
    setError(null);
    setIsLoading(false);
    setProcessingStatus('');
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        <FileUpload onFileSelect={handleFileSelect} disabled={isLoading} />
        
        <div className="mt-8">
          {isLoading && <Loader fileName={processingStatus} />}
          {error && <ErrorDisplay message={error} onRetry={resetState} />}
          {analysisHistory.length > 0 && !isLoading && !error && <ComparativeView history={analysisHistory} onReset={resetState} />}
          {!isLoading && !error && analysisHistory.length === 0 && <InitialState />}
        </div>
      </main>
    </div>
  );
};

export default App;
