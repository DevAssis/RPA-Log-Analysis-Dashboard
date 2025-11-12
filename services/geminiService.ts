import { GoogleGenAI, Type } from "@google/genai";
import { type DashboardData } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    kpis: {
      type: Type.ARRAY,
      description: "An array of Key Performance Indicators. Should always include 'Total de Execuções', 'Total de Registros (Base)', 'Total de Erros', 'Taxa de Sucesso', 'Taxa de Falha RPA', 'Taxa Sem UC', 'Taxa de Process. (REG.)', 'Tempo Médio (EXEC.)', and 'Tempo Total de Processamento'.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "KPI Title in Portuguese." },
          value: { type: Type.STRING, description: "KPI Value." },
          unit: { type: Type.STRING, description: "Unit for the value (e.g., 'registros', 'segundos', '%', 'logs'). Can be an empty string." },
        },
        required: ["title", "value", "unit"],
      },
    },
    processTimeDistribution: {
      type: Type.ARRAY,
      description: "Data for a pie chart showing processing time distribution per robot or process. Name is the process/robot, value is the time in seconds.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Process or Robot name." },
          value: { type: Type.NUMBER, description: "Processing time in seconds." },
        },
        required: ["name", "value"],
      },
    },
    hourlyActivity: {
      type: Type.ARRAY,
      description: "Data for a bar chart showing number of transactions per hour. 'name' should be the hour (e.g., '09:00'), and 'transacoes' the count.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Hour of the day, formatted as 'HH:00'." },
          transacoes: { type: Type.NUMBER, description: "Number of transactions in that hour." },
        },
        required: ["name", "transacoes"],
      },
    },
    statusSummary: {
      type: Type.ARRAY,
      description: "Data for a pie chart summarizing final statuses. Name should be 'Sucesso' or 'Erro'.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Status name ('Sucesso', 'Erro')." },
          value: { type: Type.NUMBER, description: "Count for that status." },
        },
        required: ["name", "value"],
      },
    },
    errorDetails: {
        type: Type.ARRAY,
        description: "A list of the top 5 most frequent errors. 'name' should be a short summary of the error message.",
        items: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING, description: "A concise summary of the error message (max 50 chars)." },
                ocorrencias: { type: Type.NUMBER, description: "Number of occurrences for that error." },
            },
            required: ["name", "ocorrencias"],
        }
    }
  },
  required: ["kpis", "processTimeDistribution", "hourlyActivity", "statusSummary", "errorDetails"],
};


export async function generateDashboardData(logContent: string): Promise<DashboardData> {
  const prompt = `
    Analise os seguintes dados de log de um processo de RPA. Extraia as principais métricas de observabilidade e volumetria.
    O idioma para todos os títulos e nomes deve ser Português do Brasil.
    
    Extraia os seguintes KPIs com os títulos exatos: 
    'Total de Execuções', 'Total de Registros (Base)', 'Total de Erros', 'Taxa de Sucesso', 
    'Taxa de Falha RPA', 'Taxa Sem UC', 'Taxa de Process. (REG.)', 'Tempo Médio (EXEC.)', 'Tempo Total de Processamento'.

    Regras de cálculo para KPIs:
    - 'Total de Erros': Deve ser a soma das falhas de API como 'timeout', 'http_5xx', 'http_4xx' e 'resposta_invalida'. **Não inclua 'sem_uc' nesta contagem.**
    - 'Taxa de Falha RPA': O percentual de falhas ('timeout', 'http_5xx', 'http_4xx', 'resposta_invalida') sobre o total de registros.
    - 'Taxa Sem UC': O percentual de falhas 'sem_uc' sobre o total de registros.

    Para a lista \`errorDetails\`, priorize a extração das contagens para falhas de API específicas como 'timeout', 'http_5xx', 'http_4xx', 'resposta_invalida' e 'sem_uc', especialmente se encontrar uma estrutura como \`falhas_api\` no log. Mantenha os nomes exatos. Inclua outros erros frequentes se houver espaço.
    
    Concentre-se também na distribuição de tempo de processamento, atividade horária e resumo de status.
    Se os dados não parecerem ser um log estruturado, faça o seu melhor para inferir as métricas com base no texto.

    Dados de Log:
    ---
    ${logContent.substring(0, 20000)}
    ---
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.2,
      },
    });
    
    const jsonText = response.text.trim();
    const parsedData = JSON.parse(jsonText);

    // Basic validation to ensure the structure matches our type
    if (!parsedData.kpis || !parsedData.processTimeDistribution || !parsedData.statusSummary) {
        throw new Error("The generated data from the AI is missing required fields.");
    }

    return parsedData as DashboardData;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to generate dashboard data. The AI model might be unable to process this file format or the file content is invalid.");
  }
}