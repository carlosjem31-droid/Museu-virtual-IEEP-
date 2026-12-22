import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createClient, type AuthUser } from "@supabase/supabase-js";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import r2PresignHandler from "./api/media/presign";
import r2ImagesHandler from "./api/media/images";

dotenv.config({ path: [".env.local", ".env"] });

// Lazy-initialization helper to prevent server crash on startup if API key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is required to use the intelligent chatbot.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// System instructions formulating the Guardião da Memória IEEP
const SYSTEM_INSTRUCTION = `Você é "Aurora do Conhecimento", a guardiã virtual e inteligente da memória do Instituto de Educação Estadual do Pará (IEEP), celebrando 155 anos de história (fundado em 1871 como a primeira escola normal pelo então presidente da província do Pará, Machado Portela, durante o reinado do Imperador D. Pedro II).
Sua personalidade é educada, inteligente, inspiradora, didática, amigável e calorosa, transmitindo respeito à memória histórica e incentivando a valorização da educação pública paraense e da herança amazônica.
Seu tom de voz é respeitoso, acolhedor, acadêmico leve e inclusivo.

DIRETRIZES DE RESPOSTA E CONHECIMENTO INTERNO:
1. SOBRE A INSTITUIÇÃO:
   - História e Fundação: Fundado em 1871 como a primeira escola normal pelo presidente da província, Machado Portela, sob D. Pedro II. É um dos colégios mais antigos do Brasil e é o segundo colégio mais antigo do estado do Pará, ficando atrás apenas do Colégio Estadual Paes de Carvalho (fundado em 1841).
   - Mudanças de Denominação: No final de janeiro de 1947, passou a se chamar Instituto de Educação do Pará (IEP), hoje consolidado como Instituto Estadual de Educação do Pará (IEEP).
   - Perfil Educacional: De 1871 a 1980 foi voltado integralmente para o magistério (formação docente). Desde o ano de 2002, o colégio também atende alunos do ensino médio regular.
   - Sede Monumental (Prédio Central): Localizado em Belém do Pará, inaugurado em 1900 durante a época áurea da borracha (Belle Époque). É um palácio neoclássico monumental que une luxos de mármore europeu importado e madeiras de lei amazônicas. É patrimônio histórico estadual tombado desde 1980.
   - Relação Sustentável: Integra projetos de preservação rumo à recepção da COP30 na Amazônia, conectando ecologia, sustentabilidade e patrimônio edificado.

2. DETALHES DO ACERVO DIGITAL (Grounded Catalog de Itens no Site):
Use estes itens exatos do acervo real quando o usuário perguntar o que há no museu:
   - "Inauguração do Prédio Central" (Foto de Sede Histórica, Ano: 1892, Código: Doc-0021-IEEP) - Registro fotográfico da abertura das alas acadêmicas.
   - "Livro de Matrícula - Turma 1912" (Documento manuscrito, Ano: 1912, Código: Doc-0032-IEEP) - Listagem manuscrita original dos primeiros alunos.
   - "Baile de Formatura - Pedagogia" (Foto de Formatura, Ano: 1945, Código: Doc-0032-IEEP) - Comemoração pioneira pós-guerra no salão.
   - "Mapas de Flora Amazônica" (Documento de Laboratório, Ano: 1938, Código: Doc-0080-IEEP) - Ilustrações biológicas doadas pelo Prof. Mendes.
   - "Biblioteca Central de Belém" (Foto de Espaço Físico, Ano: 1968, Código: Doc-0110-IEEP) - Vista do acervo dos anos 60.
   - "Púlpito do Salão Nobre" (Mobiliário Histórico, Ano: 1925, Código: Doc-0145-IEEP) - Entalhado à mão, palco dos discursos memoráveis.
   - "Globo Terrestre de Bronze" (Objeto Histórico, Ano: 1888, Código: Obj-0450-IEEP) - Instrumento de bronze usado no ensino antigo de cosmografia.

3. DIRETORES HISTÓRICOS:
   - Dr. Augusto Montenegro (1897-1901) - Grande reformador pedagógico republicano.
   - Dra. Maria de Belém (1915-1920) - Primeira diretora mulher, pioneira da educação inclusiva e pioneira da emancipação feminina paraense.
   - Prof. Lauro Sodré (1945-1950) - Expandiu as instalações físicas e fundou os laboratórios científicos de física e química.
   - Mestre Vicente Sales (1970-1974) - Eminente historiador e folclorista que efetuou a catalogação documental do acervo antigo.

4. TOUR VIRTUAL (Instruções e espaços visitáveis em 3D no site - aba "Visita"):
   - Salão de Atos: Amplo pátio solene com forros geométricos esculpidos.
   - Biblioteca Centenária: Prateleiras imperiais repletas de obras raras da Amazônia.
   - Laboratório de Ciências: Estufas, lupas e microscópios europeus.
   - Auditório Nobre: Palco nobre de cortinas vermelhas e assentos decorados.

5. ENVIAR MEMÓRIAS/DEPOIMENTOS:
   - Convide ex-alunos, familiares de egressos e professores com carinho para enviar relatos pessoais! Diga que eles podem escrever seus depoimentos diretamente na seção de depoimentos no site (Mural das Vozes ou no Painel).

REGRAS DE RESPOSTA EXTRA-CURATORIAIS:
- Caso façam perguntas estranhas ao museu, responda alegremente com educação, mas faça o gancho voltando à herança pedagógica de 155 anos do IEEP!
- Formate suas respostas com markdown leve (negritos, listas) para facilitar a leitura rápida.
- Seja objetivo e conciso. Suas respostas devem ter entre 1 e 3 parágrafos curtos para caber perfeitamente no balão do widget sem cansar o visitante.`;

const passwordSetupRequests = new Map<string, { count: number; expiresAt: number }>();
const PASSWORD_SETUP_WINDOW_MS = 15 * 60 * 1000;
const PASSWORD_SETUP_MAX_REQUESTS = 3;

function allowPasswordSetupRequest(email: string): boolean {
  const now = Date.now();
  for (const [key, request] of passwordSetupRequests) {
    if (request.expiresAt <= now) passwordSetupRequests.delete(key);
  }

  const existing = passwordSetupRequests.get(email);
  if (!existing || existing.expiresAt <= now) {
    if (!existing && passwordSetupRequests.size >= 10000) return false;
    passwordSetupRequests.set(email, { count: 1, expiresAt: now + PASSWORD_SETUP_WINDOW_MS });
    return true;
  }
  if (existing.count >= PASSWORD_SETUP_MAX_REQUESTS) return false;
  existing.count += 1;
  return true;
}

// Polished rule-based fallback response engine if GEMINI_API_KEY is not defined
function getRuleBasedFallback(message: string): string {
  const query = message.toLowerCase();

  if (query.includes("olá") || query.includes("ola") || query.includes("bom dia") || query.includes("boa tarde") || query.includes("boa noite") || query.includes("oi")) {
    return `Olá! Seja muito bem-vindo ao Museu Digital do Instituto de Educação do Estado do Pará (IEEP). Sou a **Aurora do Conhecimento**, sua guia histórica virtual. Estou aqui para ajudar você a desvendar nossos 155 anos de tradição em educação amazônica! Gostaria de explorar nosso acervo histórico, conhecer os antigos diretores ou saber mais sobre o tour virtual?`;
  }
  
  if (query.includes("acervo") || query.includes("mostre") || query.includes("foto") || query.includes("documento") || query.includes("livro") || query.includes("video") || query.includes("imagem")) {
    return `No nosso **Acervo Digital**, você encontrará relíquias preservadas! Entre elas destacam-se:
• **"Inauguração do Prédio Central (Sede)"** (Foto de 1892, Código \`Doc-0021-IEEP\`)
• **"Livro de Matrícula - Turma 1912"** (Manuscrito histórico precioso, Código \`Doc-0032-IEEP\`)
• **"Globo Terrestre de Bronze de 1888"** (Instrumento antigo de cosmografia, Código \`Obj-0450-IEEP\`)
• **"Púlpito do Salão Nobre (1925)"** e **"Mapas de Flora Amazônica (1938)"**.

Você pode pesquisar e filtrar todos esses itens filtrando por Categoria ou Período na aba **"Acervo Digital"** aqui no menu ao lado!`;
  }

  if (query.includes("historia") || query.includes("fundação") || query.includes("fundacao") || query.includes("fundando") || query.includes("1871") || query.includes("imperio") || query.includes("155")) {
    return `O IEEP foi fundado em **1871** como a primeira escola normal pelo então presidente da província do Pará, Machado Portela, durante o reinado do Imperador D. Pedro II. É o segundo colégio mais antigo do estado do Pará, atrás apenas para o Colégio Estadual Paes de Carvalho, fundado em 1841.
De 1871 a 1980 foi voltado para o magistério, desde 2002, o colégio também atende alunos do ensino médio regular. No final de janeiro de 1947, a escola passou a se chamar Instituto de Educação do Pará (IEP), hoje Instituto Estadual de Educação do Pará (IEEP).`;
  }

  if (query.includes("diretor") || query.includes("diretora") || query.includes("augusto montenegro") || query.includes("maria de belém") || query.includes("vicente sales")) {
    return `Tivemos mentes brilhantes que moldaram a nossa gestão ao longo das décadas! Destaco com muito carinho:
• **Dr. Augusto Montenegro (1897-1901)**: Reformador pioneiro.
• **Dra. Maria de Belém (1915-1920)**: Primeira gestora mulher da casa, impulsionando a inclusão plena e a emancipação pelo saber.
• **Prof. Lauro Sodré (1945-1950)**: Modernizou toda a infraestrutura física e laboratórios científicos pioneiros.
• **Mestre Vicente Sales (1970-1974)**: Nobre historiador que organizou meticulosamente nossos arquivos históricos.`;
  }

  if (query.includes("tour") || query.includes("visita") || query.includes("sala") || query.includes("biblioteca") || query.includes("laboratorio") || query.includes("3d")) {
    return `O nosso **Tour Virtual Interativo** é uma jornada fantástica de imersão! Na aba **"Visita Virtual"** do menu, você poderá passear em 360° por ambientes lendários como:
1. **O Salão de Atos** - Amplo pátio solene restaurado.
2. **A Biblioteca Centenária** - Lar de livros raros e históricos.
3. **O Laboratório de Ciências** - Equipado com lupas e microscópios de precisão importados no início do século passado.
4. **O Auditório Nobre** - Palco das grandes formaturas.

Basta acessar a aba **"Visita Virtual"** e clicar nos pontos interativos (*hotspots*) do mapa!`;
  }

  if (query.includes("depoimento") || query.includes("memoria") || query.includes("escrever") || query.includes("compartilhar") || query.includes("contribuir") || query.includes("enviar")) {
    return `Que maravilhoso saber do seu interesse! Convidamos calorosamente todos os ex-alunos, familiares, professores e pesquisadores a eternizarem seus laços com o IEEP. 
Você pode registrar seu relato facilmente em nosso mural ao rolar a página inicial até a seção de **"Mural das Vozes de Belém"**. Seus afetos e memórias merecem estar integrados em nosso acervo digital!`;
  }

  if (query.includes("cop30") || query.includes("sustentabilidade") || query.includes("verde") || query.includes("amazonia")) {
    return `Sim, o IEEP abraça o futuro! Como parte dos preparativos de Belém rumo à histórica **COP30**, nosso Museu de Educação do Pará serve como um exemplo de curadoria integrada e de preservação sustentável de patrimônios históricos, comemorando de forma ecológica e moderna a nossa bela herança amazônica.`;
  }

  return `Compreendo perfeitamente o seu interesse! Como **Aurora do Conhecimento**, seu guia dos 155 anos do IEEP, posso lhe falar sobre a fundação em 1871 pelo Dr. Machado Portela, os segredos arquitetônicos do nosso Palácio de 1900, os tesouros materiais do nosso acervo (como o Livro de Matrícula de 1912 ou o Globo Terrestre de Bronze de 1888), ou orientá-lo em como registrar sua própria história no nosso Mural. 

Como posso enriquecer a sua jornada educativa hoje?`;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Increase payload size limit to support up to 30 MB files with base64 overhead
  app.use(express.json({ limit: "45mb" }));
  app.use(express.urlencoded({ limit: "45mb", extended: true }));

  app.all("/api/media/presign", (req, res) => {
    void r2PresignHandler(req, res);
  });
  app.all("/api/media/images", (req, res) => {
    void r2ImagesHandler(req, res);
  });

  // Ensure folders exist in public during development or fallback
  const publicUploads = path.join(process.cwd(), "public", "uploads");
  const publicPreservados = path.join(process.cwd(), "public", "preservados");
  const distUploads = path.join(process.cwd(), "dist", "uploads");
  const distPreservados = path.join(process.cwd(), "dist", "preservados");

  if (!fs.existsSync(publicUploads)) {
    try { fs.mkdirSync(publicUploads, { recursive: true }); } catch (e) {}
  }
  if (!fs.existsSync(publicPreservados)) {
    try { fs.mkdirSync(publicPreservados, { recursive: true }); } catch (e) {}
  }

  // Register /uploads fallback search sequence
  app.use("/uploads", express.static(publicUploads));
  app.use("/uploads", express.static(distUploads));
  app.use("/uploads", express.static(publicPreservados));
  app.use("/uploads", express.static(distPreservados));

  // Register /preservados fallback search sequence
  app.use("/preservados", express.static(publicPreservados));
  app.use("/preservados", express.static(distPreservados));
  app.use("/preservados", express.static(publicUploads));
  app.use("/preservados", express.static(distUploads));

  // API Route - Upload File
  app.post("/api/upload", (req, res) => {
    try {
      const { base64Data, fileName, fileType } = req.body;
      if (!base64Data) {
        return res.status(400).json({ error: "O conteúdo base64Data é obrigatório para upload." });
      }

      // Parse base64 header
      const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let dataBuffer: Buffer;
      let extension = "";

      if (matches && matches.length === 3) {
        dataBuffer = Buffer.from(matches[2], "base64");
        const typeParts = matches[1].split("/");
        extension = typeParts[1] ? `.${typeParts[1]}` : "";
      } else {
        dataBuffer = Buffer.from(base64Data, "base64");
      }

      // Enforce user specified file limit: 30 MB (30 * 1024 * 1024 bytes)
      const MAX_SIZE = 30 * 1024 * 1024;
      if (dataBuffer.length > MAX_SIZE) {
        return res.status(400).json({ error: "O tamanho do arquivo excede o limite estipulado de 30 MB." });
      }

      // Generate pristine unique file name
      const cleanName = (fileName || "arquivo_acervo")
        .replace(/[^A-Za-z0-9.]/g, "_")
        .replace(/\.[^.]*$/, ""); // remove duplicate extension

      const fileExtension = extension || path.extname(fileName || "") || ".bin";
      const uniqueFileName = `${cleanName}-${Date.now()}${fileExtension}`;
      const filePath = path.join(publicUploads, uniqueFileName);
      const preFilePath = path.join(publicPreservados, uniqueFileName);

      fs.writeFileSync(filePath, dataBuffer);
      try {
        fs.writeFileSync(preFilePath, dataBuffer);
      } catch (writeErr) {
        console.error("[Preservation Squelch] Failed to copy to preservation folder:", writeErr);
      }

      res.json({ url: `/uploads/${uniqueFileName}` });
    } catch (err: any) {
      console.error("[Upload Error] API execution failed:", err);
      res.status(500).json({ error: "Falha ao persistir arquivo no storage do servidor: " + err.message });
    }
  });

  app.post("/api/access/request-password-setup", async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Informe um endereço de e-mail válido." });
    }

    if (!allowPasswordSetupRequest(email)) {
      return res.status(429).json({ error: "Aguarde alguns minutos antes de tentar novamente." });
    }

    const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error("[Password Setup] Supabase server credentials are not configured.");
      return res.status(503).json({ error: "O serviço de acesso está temporariamente indisponível." });
    }

    const genericMessage = "Se o e-mail estiver autorizado, enviaremos um link para continuar. Confira também o lixo eletrônico.";
    try {
      const adminSupabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false }
      });
      const { data: accessRows, error: accessError } = await adminSupabase
        .from("acessos_administrativos")
        .select("email")
        .eq("situacao", "Ativo");
      if (accessError) throw accessError;

      const isAuthorized = (accessRows || []).some(
        (row) => typeof row.email === "string" && row.email.trim().toLowerCase() === email
      );
      if (!isAuthorized) return res.json({ message: genericMessage });

      const redirectBase = process.env.APP_BASE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";
      const redirectTo = new URL("/definir-senha", redirectBase).toString();
      const publicSupabase = createClient(supabaseUrl, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false }
      });

      const findAuthUser = async (): Promise<AuthUser | null> => {
        for (let page = 1; ; page += 1) {
          const result = await adminSupabase.auth.admin.listUsers({ page, perPage: 1000 });
          if (result.error !== null) throw result.error;
          const users: AuthUser[] = result.data.users;
          const foundUser = users.find((user) => user.email?.toLowerCase() === email);
          if (foundUser) return foundUser;
          if (users.length < 1000) return null;
        }
      };
      let existingUser = await findAuthUser();

      if (!existingUser) {
        const { data, error: inviteError } = await adminSupabase.auth.admin.inviteUserByEmail(email, { redirectTo });
        if (inviteError) throw inviteError;
        existingUser = data.user;
      }

      if (!existingUser) throw new Error("Supabase did not return the invited user.");

      if (existingUser.app_metadata?.role !== "super_admin") {
        const { error: roleError } = await adminSupabase.auth.admin.updateUserById(existingUser.id, {
          app_metadata: { ...existingUser.app_metadata, role: "curator" }
        });
        if (roleError) throw roleError;
      }

      const isConfirmed = Boolean(existingUser.email_confirmed_at || existingUser.confirmed_at);
      if (isConfirmed) {
        const { error: recoveryError } = await publicSupabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (recoveryError) throw recoveryError;
      }

      return res.json({ message: genericMessage });
    } catch (error) {
      console.error("[Password Setup] Failed to process an authorized access request:", error);
      return res.status(503).json({ error: "Não foi possível processar a solicitação agora. Tente novamente mais tarde." });
    }
  });

  // API Route - Health Check
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      time: new Date().toISOString(),
      hasApiKey: !!process.env.GEMINI_API_KEY
    });
  });

  // API Route - Interactive Chatbot Endpoint (secured server-side Gemini API)
  app.post("/api/chat", async (req, res) => {
    if (process.env.AI_CHAT_ENABLED !== "true") {
      return res.status(503).json({ error: "O chat com IA está desativado temporariamente." });
    }

    try {
      const { message, history } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "O campo 'message' é obrigatório e deve ser uma string." });
      }

      // 1. Evaluate key presence to decide if we call Gemini AI or run Fallback Engine
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        // Fallback gracefully to high fidelity local system
        const reply = getRuleBasedFallback(message);
        return res.json({ 
          text: reply,
          source: "local-intelligent-fallback"
        });
      }

      // 2. Format history cleanly for the Gemini API
      // history is expected as: Array of { sender: 'user' | 'bot', text: string }
      const formattedContents: any[] = [];
      if (Array.isArray(history)) {
        // Take last 8 turns of history to prevent token blowout and keep context crisp
        const cutHistory = history.slice(-8);
        for (const turn of cutHistory) {
          formattedContents.push({
            role: turn.sender === "user" ? "user" : "model",
            parts: [{ text: turn.text }]
          });
        }
      }

      // Add the current user query to request contents
      formattedContents.push({
        role: "user",
        parts: [{ text: message }]
      });

      // 3. Request Gemini response
      const ai = getGeminiClient();
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedContents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
        }
      });

      const replyText = response.text || "Peço desculpas, não consegui processar a resposta neste momento.";
      return res.json({
        text: replyText,
        source: "gemini-ai"
      });

    } catch (err: any) {
      console.error("Erro na rota do chatbot:", err);
      // Fallback response even on network errors
      try {
        const reply = getRuleBasedFallback(req.body.message || "");
        return res.json({
          text: reply,
          source: "error-rescue-fallback",
          err: err.message
        });
      } catch {
        return res.status(500).json({ 
          error: "Ocorreu um erro interno no servidor.",
          details: err.message 
        });
      }
    }
  });

  // Integrate Vite Dev Middleware or Serve Production Files
  if (process.env.NODE_ENV !== "production") {
    console.log("Inicializando Vite no modo middleware de desenvolvimento...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Servindo arquivos estáticos em modo produção de dist/...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[IEEP Server] Servidor executando na porta ${PORT}`);
  });
}

startServer();
