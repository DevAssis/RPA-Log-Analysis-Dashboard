import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { type DashboardData, type KPI as KpiType } from '../types';

interface DashboardProps {
  data: DashboardData;
  fileName: string;
  onReset: () => void;
  showResetButton?: boolean;
}

const COLORS = ['#4f46e5', '#10b981', '#ef4444', '#f59e0b', '#3b82f6'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-800 p-2 border border-gray-700 rounded-md shadow-lg">
        <p className="label text-text-primary">{`${label}`}</p>
        {payload.map((pld: any, index: number) => (
             <p key={index} style={{ color: pld.fill }} className="intro">{`${pld.name}: ${pld.value}`}</p>
        ))}
      </div>
    );
  }
  return null;
};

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


const formatDuration = (secondsStr: string): string => {
    const totalSeconds = parseFloat(secondsStr);
    if (isNaN(totalSeconds)) return secondsStr;

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    
    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    // Always show seconds if it's the only unit or non-zero
    if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);
    
    return parts.join(' ');
};

const KPI: React.FC<{ kpi: KpiType }> = ({ kpi }) => {
    let displayValue = kpi.value;
    let displayUnit = kpi.unit;

    if (kpi.title === 'Tempo Total de Processamento') {
        const totalSeconds = parseFloat(kpi.value);
        if (!isNaN(totalSeconds)) {
            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = Math.floor(totalSeconds % 60);
            const pad = (num: number) => num.toString().padStart(2, '0');
            displayValue = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
            displayUnit = '';
        }
    } else if (kpi.title === 'Tempo Médio (EXEC.)') {
        displayValue = formatDuration(kpi.value);
        displayUnit = '';
    }
  
    const colorClass = kpiColorClasses[kpi.title] || 'text-text-primary';

    return (
        <div className="bg-card p-6 rounded-lg shadow-lg flex flex-col justify-between hover:shadow-primary/20 transition-shadow">
            <div>
                <h3 className="text-sm font-medium text-text-secondary uppercase">{kpi.title}</h3>
                <p className={`text-3xl font-bold mt-2 ${colorClass}`}>
                {displayValue}
                {displayUnit && <span className="text-lg ml-2 font-normal text-text-secondary">{displayUnit}</span>}
                </p>
            </div>
        </div>
    );
};


const ChartCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="bg-card p-6 rounded-lg shadow-lg h-[400px]">
    <h3 className="text-lg font-semibold text-text-primary mb-4">{title}</h3>
    {children}
  </div>
);

export const Dashboard: React.FC<DashboardProps> = ({ data, fileName, onReset, showResetButton = true }) => {
  const kpiOrder = [
    'Total de Execuções',
    'Total de Registros (Base)',
    'Total de Erros',
    'Taxa de Sucesso',
    'Taxa de Falha RPA',
    'Taxa Sem UC',
    'Taxa de Process. (REG.)',
    'Tempo Médio (EXEC.)',
    'Tempo Total de Processamento',
  ];

  const sortedKpis = [...data.kpis].sort((a, b) => {
    const indexA = kpiOrder.indexOf(a.title);
    const indexB = kpiOrder.indexOf(b.title);
    if (indexA === -1 && indexB === -1) return a.title.localeCompare(b.title);
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });

  return (
    <div className="flex flex-col gap-8 animate-fade-in">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h2 className="text-3xl font-bold text-text-primary">Dashboard de Análise de Logs</h2>
                <p className="text-text-secondary mt-1">Resultados para: <span className="font-medium text-primary">{fileName}</span></p>
            </div>
            {showResetButton && (
                <button 
                    onClick={onReset}
                    className="bg-primary text-white font-semibold px-6 py-2 rounded-lg hover:bg-primary/80 transition-colors"
                >
                    Analisar Outro Arquivo
                </button>
            )}
        </div>
      
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {sortedKpis.map((kpi, index) => (
          <KPI key={index} kpi={kpi} />
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Distribuição do Tempo de Processamento">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data.processTimeDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} fill="#8884d8" label>
                {data.processTimeDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Resumo de Status">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data.statusSummary} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} fill="#82ca9d" label>
                 {data.statusSummary.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.name === 'Sucesso' ? COLORS[1] : COLORS[2]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
        
        <div className="lg:col-span-2">
            <ChartCard title="Atividade por Hora">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.hourlyActivity} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(79, 70, 229, 0.2)'}} />
                <Legend />
                <Bar dataKey="transacoes" fill="#4f46e5" />
                </BarChart>
            </ResponsiveContainer>
            </ChartCard>
        </div>

        <div className="lg:col-span-2">
            <ChartCard title="Dados Sem Retorno API">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={data.errorDetails} margin={{ top: 20, right: 30, left: 80, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" />
                <YAxis dataKey="name" type="category" width={150} stroke="#9ca3af" tick={{fontSize: 12}} />
                <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(239, 68, 68, 0.2)'}} />
                <Legend />
                <Bar dataKey="ocorrencias" fill="#ef4444" />
                </BarChart>
            </ResponsiveContainer>
            </ChartCard>
        </div>
      </div>
    </div>
  );
};