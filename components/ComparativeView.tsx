import React, { useMemo, useState, useRef } from 'react';
import { type AnalysisResult } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { generatePdfReport } from '../services/pdfService';
import { Dashboard } from './Dashboard';

const parseDateFromFileName = (fileName: string): Date | null => {
    const match = fileName.match(/(\d{4})[-_]?(\d{2})[-_]?(\d{2})/);
    if (match) {
        const [_, year, month, day] = match;
        if (parseInt(month, 10) >= 1 && parseInt(month, 10) <= 12 && parseInt(day, 10) >= 1 && parseInt(day, 10) <= 31) {
            const date = new Date(`${year}-${month}-${day}T00:00:00`);
            if (!isNaN(date.getTime())) {
                return date;
            }
        }
    }
    return null;
};

const AggregatedKpiCard: React.FC<{ title: string; value: string; unit?: string }> = ({ title, value, unit }) => {
    const kpiColorClasses: { [key: string]: string } = {
        'Total de Execuções': 'text-blue-400',
        'Total de Registros (Base)': 'text-purple-400',
        'Total de Erros': 'text-red-500',
        'Taxa de Sucesso': 'text-green-400',
        'Taxa de Falha RPA': 'text-rose-400',
        'Taxa Sem UC': 'text-orange-400',
        'Taxa de Process. (REG.)': 'text-sky-400',
        'Tempo Médio (EXEC.)': 'text-yellow-400',
        'Tempo Total de Processamento': 'text-yellow-400',
    };
    const colorClass = kpiColorClasses[title] || 'text-text-primary';

    return (
        <div className="bg-card p-4 rounded-lg shadow-md flex flex-col justify-between">
            <h3 className="text-sm font-medium text-text-secondary uppercase">{title}</h3>
            <p className={`text-2xl font-bold mt-1 ${colorClass}`}>
                {value}
                {unit && <span className="text-base ml-1 font-normal text-text-secondary">{unit}</span>}
            </p>
        </div>
    );
};

const CustomVolumetryTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      
      const formatProcessingTime = (secondsValue: string | number): string => {
        const totalSeconds = typeof secondsValue === 'string' ? parseFloat(secondsValue) : secondsValue;
        if (isNaN(totalSeconds)) return 'N/A';
  
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = Math.floor(totalSeconds % 60);
      
        const parts = [];
        if (hours > 0) parts.push(`${hours}h`);
        if (minutes > 0) parts.push(`${minutes}m`);
        if (seconds >= 0) parts.push(`${seconds}s`);
        
        return parts.length > 0 ? parts.join(' ') : '0s';
      };

      return (
        <div className="bg-gray-800 p-3 border border-gray-700 rounded-md shadow-lg text-sm">
          <p className="label text-text-primary font-bold mb-2">{`Data: ${label}`}</p>
          <p className="text-text-secondary truncate max-w-xs">{`Arquivo: ${dataPoint.fileName}`}</p>
          <p className="intro" style={{ color: payload[0].color }}>{`Total de Registros: ${dataPoint['Total de Registros'].toLocaleString('pt-BR')}`}</p>
          <p className="intro text-yellow-400">{`Tempo de Processamento: ${formatProcessingTime(dataPoint.tempoProcessamento)}`}</p>
        </div>
      );
    }
    return null;
};

interface ComparativeViewProps {
    history: AnalysisResult[];
    onReset: () => void;
}

export const ComparativeView: React.FC<ComparativeViewProps> = ({ history, onReset }) => {
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const overviewRef = useRef<HTMLDivElement>(null);
    const volumetryChartRef = useRef<HTMLDivElement>(null);
    const [selectedReportId, setSelectedReportId] = useState<string | null>(history.length > 0 ? history[0].id : null);


    const handleGeneratePdf = async () => {
        setIsGeneratingPdf(true);
        try {
            const individualReportElement = document.getElementById('individual-report-section');
            await generatePdfReport(
                [overviewRef.current, volumetryChartRef.current, individualReportElement], 
                `Relatorio_Analise_Logs.pdf`
            );
        } catch (error) {
            console.error("Failed to generate PDF", error);
            alert("Falha ao gerar o relatório em PDF.");
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const aggregatedErrors = useMemo(() => {
        const errorCounts = new Map<string, number>();

        const errorMapping: { [key: string]: string[] } = {
            'Timeout': ['timeout'],
            'Erro HTTP 5xx': ['http_5xx', 'http 5xx'],
            'Erro HTTP 4xx': ['http_4xx', 'http 4xx'],
            'Resposta Inválida': ['resposta_invalida', 'resposta invalida'],
            'Sem UC': ['sem uc', 'sem_uc'],
        };

        history.forEach(result => {
            (result.data.errorDetails || []).forEach(error => {
                const errorNameLower = error.name.toLowerCase();
                const occurrences = Number(error.ocorrencias) || 0;

                for (const [displayName, keywords] of Object.entries(errorMapping)) {
                    if (keywords.some(kw => errorNameLower.includes(kw))) {
                        errorCounts.set(displayName, (errorCounts.get(displayName) || 0) + occurrences);
                        break; 
                    }
                }
            });
        });
        
        return Array.from(errorCounts.entries())
            .map(([name, ocorrencias]) => ({ name, ocorrencias }))
            .filter(e => e.ocorrencias > 0)
            .sort((a, b) => b.ocorrencias - a.ocorrencias);
    }, [history]);

    const aggregatedKpis = useMemo(() => {
        if (history.length === 0) return [];
        
        const kpiMap = new Map<string, { total: number; count: number; unit: string, isRate: boolean }>();
        
        history.forEach(result => {
            result.data.kpis.forEach(kpi => {
                // Normalize title from older versions
                const normalizedTitle = kpi.title === 'Total Sem UC' ? 'Taxa Sem UC' : kpi.title;
                const existing = kpiMap.get(normalizedTitle) || { total: 0, count: 0, unit: kpi.unit, isRate: normalizedTitle.toLowerCase().includes('taxa') || normalizedTitle.toLowerCase().includes('tempo médio')};
                const value = parseFloat(kpi.value.replace(',', '.'));
                if (!isNaN(value)) {
                    kpiMap.set(normalizedTitle, {
                        ...existing,
                        total: existing.total + value,
                        count: existing.count + 1,
                    });
                }
            });
        });

        const kpiOrder = [
            'Total de Execuções', 'Total de Registros (Base)', 'Total de Erros',
            'Taxa de Sucesso', 'Taxa de Falha RPA', 'Taxa Sem UC', 'Taxa de Process. (REG.)',
            'Tempo Médio (EXEC.)', 'Tempo Total de Processamento'
        ];
        
        const calculatedKpis = kpiOrder.map(title => {
            const data = kpiMap.get(title);
            if (!data) return null;

            let finalValue: string;
            let finalUnit = data.unit;

            if (data.isRate && title !== 'Taxa de Falha RPA' && title !== 'Taxa Sem UC') {
                finalValue = (data.total / data.count).toFixed(1);
                finalUnit = data.unit || '%';
            } else if (title.toLowerCase().includes('tempo')) {
                const totalSeconds = title.includes('Médio') ? data.total / data.count : data.total;
                const hours = Math.floor(totalSeconds / 3600);
                const minutes = Math.floor((totalSeconds % 3600) / 60);
                const seconds = Math.floor(totalSeconds % 60);
                
                if(title === 'Tempo Total de Processamento'){
                    finalValue = [hours, minutes, seconds].map(v => v.toString().padStart(2, '0')).join(':');
                } else { // Tempo Médio
                    const parts = [];
                    if (hours > 0) parts.push(`${hours}h`);
                    if (minutes > 0) parts.push(`${minutes}m`);
                    if (seconds >= 0 || parts.length === 0) parts.push(`${seconds}s`);
                    finalValue = parts.join(' ');
                }
                finalUnit = '';
            } else if (title === 'Taxa de Falha RPA' || title === 'Taxa Sem UC') {
                finalValue = '0.0'; // Will be recalculated
                finalUnit = '%';
            }
             else {
                 finalValue = data.total.toLocaleString('pt-BR');
            }

            return { title: title, value: finalValue, unit: finalUnit };
        }).filter((kpi): kpi is { title: string; value: string; unit: string } => kpi !== null);
        
        // Recalculate rates and totals based on aggregated errors
        const totalRegistrosData = kpiMap.get('Total de Registros (Base)');
        const totalRegistros = totalRegistrosData ? totalRegistrosData.total : 0;
        
        const semUcError = aggregatedErrors.find(e => e.name === 'Sem UC');
        const semUcCount = semUcError ? semUcError.ocorrencias : 0;
        
        const totalApiErrorsWithoutSemUc = aggregatedErrors
            .filter(e => e.name !== 'Sem UC')
            .reduce((sum, error) => sum + error.ocorrencias, 0);

        const totalErrosKpi = calculatedKpis.find(kpi => kpi.title === 'Total de Erros');
        if (totalErrosKpi) {
            totalErrosKpi.value = totalApiErrorsWithoutSemUc.toLocaleString('pt-BR');
            totalErrosKpi.unit = '';
        }

        const failureRateKpi = calculatedKpis.find(kpi => kpi.title === 'Taxa de Falha RPA');
        if (failureRateKpi && totalRegistros > 0) {
            const newFailureRate = (totalApiErrorsWithoutSemUc / totalRegistros) * 100;
            failureRateKpi.value = newFailureRate.toFixed(1);
        }

        const semUcKpi = calculatedKpis.find(kpi => kpi.title === 'Taxa Sem UC');
        if (semUcKpi && totalRegistros > 0) {
            const newSemUcRate = (semUcCount / totalRegistros) * 100;
            semUcKpi.value = newSemUcRate.toFixed(1);
        }

        return calculatedKpis;

    }, [history, aggregatedErrors]);

    const volumetryChartData = useMemo(() => {
        return history.map(result => {
            const fileDate = parseDateFromFileName(result.fileName);
            const dateLabel = fileDate ? fileDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : result.fileName.substring(0, 10);
            
            const totalRegistrosKPI = result.data.kpis.find(kpi => kpi.title === 'Total de Registros (Base)');
            const tempoProcessamentoKPI = result.data.kpis.find(kpi => kpi.title === 'Tempo Total de Processamento');

            return {
                name: dateLabel,
                date: fileDate || new Date(result.analysisDate),
                fileName: result.fileName,
                'Total de Registros': totalRegistrosKPI ? parseFloat(totalRegistrosKPI.value) || 0 : 0,
                tempoProcessamento: tempoProcessamentoKPI ? parseFloat(tempoProcessamentoKPI.value) || 0 : 0,
            };
        }).sort((a, b) => a.date.getTime() - b.date.getTime());
    }, [history]);
    
    const selectedReport = useMemo(() => {
        return history.find(h => h.id === selectedReportId) || null;
    }, [history, selectedReportId]);

    if (history.length === 0) return null;
    if (history.length === 1) return <Dashboard data={history[0].data} fileName={history[0].fileName} onReset={onReset} />;

    return (
        <div className="flex flex-col gap-8 animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-text-primary">Análise Comparativa de Volumetria</h2>
                    <p className="text-text-secondary mt-1">Resultados para {history.length} arquivo(s) analisado(s).</p>
                </div>
                 <div className="flex gap-4">
                    <button 
                        onClick={handleGeneratePdf}
                        disabled={isGeneratingPdf}
                        className="bg-green-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                    >
                        {isGeneratingPdf ? 'Gerando...' : 'Gerar Relatório PDF'}
                    </button>
                    <button 
                        onClick={onReset}
                        className="bg-primary text-white font-semibold px-6 py-2 rounded-lg hover:bg-primary/80 transition-colors"
                    >
                        Analisar Outros Arquivos
                    </button>
                </div>
            </div>
            
            <div ref={overviewRef}>
                {aggregatedKpis.length > 0 && (
                    <div className="bg-card p-6 rounded-lg shadow-lg">
                        <h3 className="text-lg font-semibold text-text-primary mb-4">Visão Geral</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {aggregatedKpis.map(kpi => (
                                <AggregatedKpiCard key={kpi.title} title={kpi.title} value={kpi.value} unit={kpi.unit} />
                            ))}
                        </div>
                    </div>
                )}
                 {aggregatedErrors && aggregatedErrors.length > 0 && (
                     <div className="mt-8 bg-card p-6 rounded-lg shadow-lg">
                        <h3 className="text-lg font-semibold text-text-primary mb-4">
                           Dados Sem Retorno API
                        </h3>
                        <ul className="space-y-2">
                            {aggregatedErrors.map((error, index) => (
                                <li key={index} className="flex justify-between items-center text-sm p-2 rounded transition-colors hover:bg-gray-700/50">
                                    <span className="text-text-secondary truncate pr-4" title={error.name}>
                                        {error.name}
                                    </span>
                                    <span className="font-bold text-red-400 text-base">{error.ocorrencias.toLocaleString('pt-BR')}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            
            <div ref={volumetryChartRef} className="bg-card p-6 rounded-lg shadow-lg h-[400px]">
                <h3 className="text-lg font-semibold text-text-primary mb-4">Volumetria (Total de Registros) vs. Data de Processamento</h3>
                <ResponsiveContainer width="100%" height="90%">
                    <LineChart data={volumetryChartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="name" stroke="#9ca3af" />
                        <YAxis stroke="#9ca3af" />
                        <Tooltip content={<CustomVolumetryTooltip />} />
                        <Legend wrapperStyle={{ paddingTop: '20px' }} />
                        <Line type="monotone" dataKey="Total de Registros" stroke="#a78bfa" strokeWidth={2} activeDot={{ r: 8 }} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
            
            <div className="mt-8">
                <h2 className="text-2xl font-bold text-text-primary mb-4">Relatórios Individuais</h2>
                <select
                    value={selectedReportId || ''}
                    onChange={(e) => setSelectedReportId(e.target.value)}
                    className="w-full md:w-1/3 bg-card border border-gray-600 rounded-lg p-3 text-text-primary focus:ring-primary focus:border-primary mb-6"
                >
                    {history.map(result => (
                        <option key={result.id} value={result.id}>
                            {result.fileName}
                        </option>
                    ))}
                </select>
                {selectedReport && (
                    <div id="individual-report-section">
                        <Dashboard 
                            key={selectedReport.id} 
                            data={selectedReport.data} 
                            fileName={selectedReport.fileName} 
                            onReset={onReset}
                            showResetButton={false} 
                        />
                    </div>
                )}
            </div>
        </div>
    );
};