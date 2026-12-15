import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, MessageSquare, RotateCcw, X } from 'lucide-react';
import { Bookmark, Category } from '../types/bookmarks';

export interface ChatPageContext {
  pageKey: string;
  pageTitle: string;
  pageType: 'category' | 'all' | 'pinned' | 'overview';
  categoryDescription?: string;
  activeTags: string[];
  bookmarks: Bookmark[];
  categoriesById: Record<string, Category>;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface GeminiChatbotProps {
  isOpen: boolean;
  onClose: () => void;
  context: ChatPageContext;
  layoutMode: 'panel' | 'overlay';
}

function getStarterPrompts(context: ChatPageContext): string[] {
  if (context.pageType === 'overview') {
    return [
      'How should I structure my bookmark categories?',
      'Suggest a clean tagging system for work and reading',
      'What kinds of links belong in a Reading List page?',
    ];
  }
  if (context.bookmarks.length === 0) {
    return [
      `Suggest 5 high-quality links for ${context.pageTitle}`,
      `What tags work best for ${context.pageTitle}?`,
      `Write a short description for ${context.pageTitle}`,
    ];
  }
  return [
    `Summarize the bookmarks on ${context.pageTitle}`,
    'Suggest tags to organize these links better',
    'Recommend 3 complementary resources to add next',
  ];
}

export function GeminiChatbot({
  isOpen,
  onClose,
  context,
  layoutMode,
}: GeminiChatbotProps) {
  const [threadsByPage, setThreadsByPage] = useState<Record<string, ChatMessage[]>>({});
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const messages = threadsByPage[context.pageKey] ?? [];
  const starterPrompts = getStarterPrompts(context);

  useEffect(() => {
    setError(null);
  }, [context.pageKey]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming, isOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!isOpen) return null;

  const handleResetThread = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setError(null);
    setThreadsByPage((prev) => ({
      ...prev,
      [context.pageKey]: [],
    }));
  };

  const sendMessage = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || isStreaming) return;

    const targetPageKey = context.pageKey;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: prompt,
    };
    const modelMsgId = `m_${Date.now() + 1}`;

    const priorMessages = threadsByPage[targetPageKey] ?? [];
    const nextHistory = [...priorMessages, userMsg];

    setThreadsByPage((prev) => ({
      ...prev,
      [targetPageKey]: [...nextHistory, { id: modelMsgId, role: 'model', text: '' }],
    }));
    setInput('');
    setError(null);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          pageContext: {
            pageTitle: context.pageTitle,
            pageType: context.pageType,
            categoryDescription: context.categoryDescription ?? '',
            activeTags: context.activeTags,
            totalBookmarksInPage: context.bookmarks.length,
            bookmarks: context.bookmarks.slice(0, 60).map((b) => ({
              title: b.title,
              domain: b.domain,
              url: b.url,
              tags: b.tags,
              note: b.note,
              categoryName: context.categoriesById[b.categoryId]?.name,
            })),
          },
        }),
      });

      if (!response.ok) {
        let errText = `Request failed (${response.status})`;
        try {
          const parsed = (await response.json()) as { error?: string };
          if (parsed?.error) errText = parsed.error;
        } catch {
          // ignore parse failure
        }
        throw new Error(errText);
      }

      if (!response.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const eventChunk of events) {
          const line = eventChunk
            .split('\n')
            .find((l) => l.startsWith('data:'));
          if (!line) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;

          const parsed = JSON.parse(payloadStr) as {
            text?: string;
            done?: boolean;
            error?: string;
          };

          if (parsed.error) {
            throw new Error(parsed.error);
          }

          if (parsed.text) {
            const delta = parsed.text;
            setThreadsByPage((prev) => {
              const list = prev[targetPageKey] ?? [];
              return {
                ...prev,
                [targetPageKey]: list.map((msg) =>
                  msg.id === modelMsgId ? { ...msg, text: msg.text + delta } : msg
                ),
              };
            });
          }
        }
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
      setError(msg);
      setThreadsByPage((prev) => {
        const list = prev[targetPageKey] ?? [];
        return {
          ...prev,
          [targetPageKey]: list.filter((m) => !(m.id === modelMsgId && m.text.trim() === '')),
        };
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const chatInner = (
    <div className="flex flex-col h-full bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
      <div className="lg:hidden pt-3 pb-1 flex justify-center shrink-0">
        <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
      </div>

      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              Gemini Assistant
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
            {context.pageTitle}
            {context.pageType !== 'overview' && (
              <>
                {' '}·{' '}
                <span className="font-mono-tabular">
                  {context.bookmarks.length} {context.bookmarks.length === 1 ? 'link' : 'links'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetThread}
              aria-label="Clear conversation"
              title="Reset chat for this page"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Gemini assistant"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
        {messages.length === 0 ? (
          <div className="py-2">
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Ask Gemini anything about <strong className="font-medium text-slate-900 dark:text-slate-100">{context.pageTitle}</strong>—summarize saved links, refine tags, or discover related resources.
            </p>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Suggested prompts
              </p>
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="w-full text-left px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  msg.role === 'user'
                    ? 'bg-blue-700 text-white rounded-br-md'
                    : 'bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 rounded-bl-md'
                }`}
              >
                {msg.text || (
                  <span className="text-xs text-slate-500 dark:text-slate-400">Thinking...</span>
                )}
              </div>
            </div>
          ))
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 leading-relaxed"
          >
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pb-safe shrink-0"
      >
        <div className="flex items-end gap-2">
          <label htmlFor="gemini-chat-input" className="sr-only">
            Message Gemini
          </label>
          <textarea
            id="gemini-chat-input"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder={`Ask about ${context.pageTitle}...`}
            disabled={isStreaming}
            className="flex-1 px-3.5 py-2.5 min-h-[44px] max-h-28 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600 resize-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isStreaming}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );

  if (layoutMode === 'panel') {
    return (
      <>
        {/* Desktop docked side panel */}
        <aside
          aria-label="Gemini Assistant"
          className="hidden lg:flex w-[360px] xl:w-[384px] shrink-0 border-l border-slate-200 dark:border-slate-800 h-screen sticky top-0 flex-col"
        >
          {chatInner}
        </aside>

        {/* Mobile / Tablet bottom sheet */}
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Gemini Assistant"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div className="w-full h-[82vh] max-h-[680px] rounded-t-3xl overflow-hidden border-t border-slate-200 dark:border-slate-800 shadow-2xl">
            {chatInner}
          </div>
        </div>
      </>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-slate-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Gemini Assistant"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:w-[400px] h-[82vh] sm:h-full rounded-t-3xl sm:rounded-none overflow-hidden border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 shadow-2xl">
        {chatInner}
      </div>
    </div>
  );
}
