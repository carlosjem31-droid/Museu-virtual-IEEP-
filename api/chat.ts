import { GoogleGenAI } from '@google/genai';

type ApiRequest = {
  method?: string;
  body?: unknown;
};

type ApiResponse = {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
};

const SYSTEM_INSTRUCTION = `Você é Aurora do Conhecimento, guia virtual do Museu Digital do Instituto Estadual de Educação do Pará (IEEP). Responda em português brasileiro, com cordialidade e de forma breve. Ajude com a história do IEEP, seu acervo e a visita virtual. Não invente dados específicos quando não tiver certeza.`;

function fallback(message: string): string {
  const query = message.toLowerCase();
  if (query.includes('1871') || query.includes('fundação') || query.includes('fundacao')) {
    return 'O IEEP foi fundado em 1871 como escola normal e preserva uma longa história da educação paraense. Explore as seções História e Acervo Digital para conhecer mais.';
  }
  if (query.includes('acervo') || query.includes('museu')) {
    return 'O Acervo Digital reúne registros, fotografias e documentos da história do IEEP. Você pode explorar os itens pela seção Acervo Digital do site.';
  }
  return 'Sou a Aurora do Conhecimento, guia virtual do Museu Digital do IEEP. Explore o Acervo Digital, a História e a Visita Virtual para conhecer mais sobre a instituição.';
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  if (process.env.AI_CHAT_ENABLED !== 'true') {
    return res.status(503).json({ error: 'O chat com IA está desativado temporariamente.' });
  }

  const body = typeof req.body === 'object' && req.body !== null
    ? req.body as { message?: unknown; history?: unknown }
    : {};
  if (typeof body.message !== 'string' || !body.message.trim()) {
    return res.status(400).json({ error: "O campo 'message' é obrigatório e deve ser uma string." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.json({ text: fallback(body.message), source: 'local-intelligent-fallback' });

  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  if (Array.isArray(body.history)) {
    for (const turn of body.history.slice(-8)) {
      if (typeof turn !== 'object' || turn === null) continue;
      const entry = turn as { sender?: unknown; text?: unknown };
      if (typeof entry.text !== 'string') continue;
      contents.push({
        role: entry.sender === 'user' ? 'user' : 'model',
        parts: [{ text: entry.text }]
      });
    }
  }
  contents.push({ role: 'user', parts: [{ text: body.message }] });

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents,
      config: { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.7 }
    });
    return res.json({ text: response.text || fallback(body.message), source: 'gemini-ai' });
  } catch (error) {
    console.error('[Chat] Gemini request failed:', error);
    return res.json({ text: fallback(body.message), source: 'error-rescue-fallback' });
  }
}
