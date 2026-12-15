import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

interface BookmarkContextItem {
  title: string;
  domain: string;
  url: string;
  tags: string[];
  note: string;
  categoryName?: string;
}

interface PageContextInput {
  pageTitle?: string;
  pageType?: 'category' | 'all' | 'pinned' | 'overview';
  categoryDescription?: string;
  activeTags?: string[];
  totalBookmarksInPage?: number;
  bookmarks?: BookmarkContextItem[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function buildSystemInstruction(ctx?: PageContextInput): string {
  const pageTitle = sanitizeString(ctx?.pageTitle, 100) || 'Bookmark Library';
  const pageType = ctx?.pageType || 'overview';
  const desc = sanitizeString(ctx?.categoryDescription, 240);
  const activeTags = Array.isArray(ctx?.activeTags)
    ? ctx.activeTags.slice(0, 10).map((t) => sanitizeString(t, 32)).filter(Boolean)
    : [];
  const rawBookmarks = Array.isArray(ctx?.bookmarks) ? ctx.bookmarks.slice(0, 60) : [];

  const bookmarkLines = rawBookmarks.map((b, idx) => {
    const title = sanitizeString(b?.title, 120);
    const domain = sanitizeString(b?.domain, 100);
    const url = sanitizeString(b?.url, 300);
    const note = sanitizeString(b?.note, 180);
    const tags = Array.isArray(b?.tags)
      ? b.tags.slice(0, 10).map((t) => sanitizeString(t, 28)).filter(Boolean).join(', ')
      : '';
    const cat = sanitizeString(b?.categoryName, 50);
    return `${idx + 1}. "${title}" (${domain})${cat ? ` [Category: ${cat}]` : ''}${tags ? ` [Tags: ${tags}]` : ''}${note ? ` — Note: ${note}` : ''} | URL: ${url}`;
  });

  const lines: string[] = [
    'You are the built-in Gemini bookmark assistant inside Folio, a cloud-synchronized bookmark manager.',
    'Help the user explore, summarize, organize, tag, compare, and find resources within their current page or suggest useful additions.',
    'Be concise, practical, and clear. Format lists cleanly using plain text or simple bullet points. Do not invent saved bookmarks that are not in the provided list.',
    '',
    `Current Page: ${pageTitle} (${pageType})`,
  ];

  if (desc) {
    lines.push(`Page Description: ${desc}`);
  }
  if (activeTags.length > 0) {
    lines.push(`Active Tag Filters: ${activeTags.join(', ')}`);
  }
  if (typeof ctx?.totalBookmarksInPage === 'number') {
    lines.push(`Visible Bookmarks on Page: ${ctx.totalBookmarksInPage}`);
  }

  if (bookmarkLines.length > 0) {
    lines.push('', 'Saved Bookmarks in Current View:', ...bookmarkLines);
  } else {
    lines.push('', 'Saved Bookmarks in Current View: (none currently visible)');
  }

  return lines.join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      messages?: ChatMessageInput[];
      pageContext?: PageContextInput;
    };

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'At least one message is required.' });
      return;
    }

    const sanitizedMessages = body.messages
      .slice(-24)
      .filter(
        (m): m is ChatMessageInput =>
          (m?.role === 'user' || m?.role === 'model') && typeof m?.text === 'string' && m.text.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        parts: [{ text: m.text.trim().slice(0, 4000) }],
      }));

    if (sanitizedMessages.length === 0 || sanitizedMessages[sanitizedMessages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'The latest message must be a non-empty user message.' });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Server configuration error.';
      res.status(500).json({ error: msg });
      return;
    }

    const systemInstruction = buildSystemInstruction(body.pageContext);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents: sanitizedMessages,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Failed to generate response.';
      let friendly = rawMessage;
      if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
        friendly = 'Gemini API key error. Please verify your API key in Settings > Secrets.';
      } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        friendly = 'Rate limit or quota reached for Gemini API. Please try again shortly.';
      }
      res.write(`data: ${JSON.stringify({ error: friendly })}\n\n`);
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Folio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Folio server:', err);
  process.exit(1);
});
