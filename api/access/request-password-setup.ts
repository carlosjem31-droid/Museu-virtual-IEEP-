type ApiResponse = {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
};

export default function handler(req: { method?: string }, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  return res.status(410).json({
    error: 'A criação e recuperação de contas é feita localmente por um administrador do banco Turso.'
  });
}
