import { ArrowRight, Bookmark, Cloud, Layers, MessageSquare, Moon, Sun } from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  isSigningIn: boolean;
  errorMessage: string | null;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenChat: () => void;
}

const PREVIEW_CATEGORIES = [
  { name: 'Design & UI', count: 14, active: true },
  { name: 'Engineering', count: 23, active: false },
  { name: 'Reading List', count: 9, active: false },
  { name: 'Tools & Utilities', count: 11, active: false },
];

const PREVIEW_BOOKMARKS = [
  {
    monogram: 'PT',
    title: 'Practical Typography by Matthew Butterick',
    domain: 'practicaltypography.com',
    tags: ['typography', 'editorial', 'reference'],
    date: 'Dec 12',
  },
  {
    monogram: 'RC',
    title: 'Radix Colors — Accessible Palette System',
    domain: 'radix-ui.com',
    tags: ['color', 'accessibility', 'ui'],
    date: 'Dec 10',
  },
  {
    monogram: 'SG',
    title: 'Spatial Grid & Proportion Notes',
    domain: 'swissgrid.design',
    tags: ['layout', 'typography'],
    date: 'Dec 08',
  },
];

export function AuthGate({
  onSignIn,
  isSigningIn,
  errorMessage,
  darkMode,
  onToggleTheme,
  onOpenChat,
}: AuthGateProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-slate-200/80 dark:border-slate-800/80">
        <a
          href="#/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          Folio
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
          <a href="#categories-preview" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
            Categories
          </a>
          <a href="#features-overview" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
            Cloud Sync
          </a>
          <button
            type="button"
            onClick={onOpenChat}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Gemini Assistant
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void onSignIn()}
            disabled={isSigningIn}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 lg:py-20">
        <div
          id="categories-preview"
          className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-stretch"
        >
          <div className="lg:col-span-5 flex flex-col justify-center">
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.1] [text-wrap:balance]">
              Every bookmark category, its own calm page.
            </h1>
            <p className="mt-5 text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-md">
              Organize links into dedicated category pages, filter instantly by tags, chat with
              Gemini about what you saved, and stay synchronized across desktop and mobile.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void onSignIn()}
                disabled={isSigningIn}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <span>{isSigningIn ? 'Connecting to Google...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>Ask Gemini</span>
              </button>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="mt-4 text-sm text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3.5 py-2.5"
              >
                {errorMessage}
              </p>
            )}

            <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
              Private Firestore cloud library · Real-time sync across devices · Free to start
            </p>
          </div>

          <div className="lg:col-span-7 flex">
            <div className="w-full rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col sm:flex-row">
              <div className="sm:w-52 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-900/40">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 px-2 mb-2">
                  Categories
                </p>
                <div className="space-y-1">
                  {PREVIEW_CATEGORIES.map((cat) => (
                    <div
                      key={cat.name}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-sm ${
                        cat.active
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium border border-slate-200/80 dark:border-slate-700'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-xs font-mono-tabular text-slate-400 dark:text-slate-500 ml-2">
                        {cat.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex-1 p-5 sm:p-6 flex flex-col">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Design & UI
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      14 bookmarks · 6 tags · Synced
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular text-blue-700 dark:text-blue-400">
                    #/category/design-ui
                  </span>
                </div>

                <div className="flex items-center gap-1.5 py-3 border-b border-slate-100 dark:border-slate-800 overflow-x-auto">
                  <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-blue-700 text-white whitespace-nowrap">
                    typography
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 whitespace-nowrap">
                    color
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 whitespace-nowrap">
                    accessibility
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 whitespace-nowrap">
                    layout
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 flex-1">
                  {PREVIEW_BOOKMARKS.map((item) => (
                    <div key={item.title} className="py-3.5 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono-tabular text-xs font-medium flex items-center justify-center shrink-0 mt-0.5">
                        {item.monogram}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-tabular">{item.domain}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.tags.join(' · ')}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{item.date}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <section
          id="features-overview"
          className="mt-16 pt-12 border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          <div>
            <Layers className="w-5 h-5 text-blue-700 dark:text-blue-400 mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Dedicated category pages
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every category opens as its own focused page with its own URL, tag index, search bar,
              and layout controls.
            </p>
          </div>
          <div>
            <Bookmark className="w-5 h-5 text-blue-700 dark:text-blue-400 mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Multi-tag filtering & Gemini chat
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Combine tags using Any or All matching, and open the page-aware Gemini chatbot to
              summarize or organize your saved links.
            </p>
          </div>
          <div>
            <Cloud className="w-5 h-5 text-blue-700 dark:text-blue-400 mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Desktop and mobile cloud sync
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Changes sync live through Firestore so bookmarks saved on your phone appear
              immediately on desktop.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
