import { useState } from 'react';
import { MessageSquare, Copy, CheckCircle2, Search, Database, Bell, CreditCard, Tag, ChevronRight } from 'lucide-react';
import { usePromptLibrary, useNotificationTemplates, type PromptEntry, type NotificationTemplate } from '../../hooks/useEngineData';
import { supabase } from '../../lib/supabase';

// ─── Prompt Manager ────────────────────────────────────────────────────────────

function PromptCard({ prompt, onCopy }: { prompt: PromptEntry; onCopy: (text: string) => void }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    onCopy(prompt.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <p className="text-sm font-bold text-slate-800">{prompt.name}</p>
          {prompt.category && <span className="text-xs bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded mt-1 inline-block capitalize">{prompt.category}</span>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {prompt.model && <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{prompt.model}</span>}
          <button onClick={handleCopy} className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
            {copied ? <CheckCircle2 size={14} className="text-success-500" /> : <Copy size={14} />}
          </button>
        </div>
      </div>
      <div className="bg-slate-50 rounded-xl p-3 mt-2">
        <p className="text-xs text-slate-600 font-mono leading-relaxed line-clamp-4 whitespace-pre-wrap">{prompt.content}</p>
      </div>
    </div>
  );
}

export function PromptManager() {
  const { data: prompts, loading } = usePromptLibrary();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [copied, setCopied] = useState<string | null>(null);

  const categories = ['all', ...Array.from(new Set(prompts.map(p => p.category ?? 'uncategorized').filter(Boolean)))];
  const filtered = prompts.filter(p => {
    const matchCat = category === 'all' || (p.category ?? 'uncategorized') === category;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.content.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(text.slice(0, 20));
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-28 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;

  if (prompts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No prompts configured</p>
        <p className="text-xs text-slate-400 mt-1">Add entries to the <code className="bg-slate-100 px-1 rounded">ai_prompt_library</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-300"
            placeholder="Search prompts…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {categories.map(c => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${category === c ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {c}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {filtered.map(p => <PromptCard key={p.id} prompt={p} onCopy={handleCopy} />)}
        {filtered.length === 0 && <p className="text-sm text-slate-400 text-center py-6">No prompts match your search.</p>}
      </div>
    </div>
  );
}

// ─── Notification Manager ─────────────────────────────────────────────────────

const CHANNEL_ICONS: Record<string, string> = { in_app: '🔔', email: '✉️', sms: '💬', push: '📱' };

function TemplateCard({ tmpl }: { tmpl: NotificationTemplate }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 px-5 py-4 hover:bg-slate-50 transition-colors text-left">
        <div className="p-2 bg-primary-50 rounded-xl shrink-0"><Bell size={13} className="text-primary-600" /></div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-800">{tmpl.name}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-slate-400">{tmpl.event_type}</span>
            <span className="text-slate-200">·</span>
            <div className="flex gap-1">
              {tmpl.channels.map(ch => <span key={ch} title={ch}>{CHANNEL_ICONS[ch] ?? ch}</span>)}
            </div>
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          {(tmpl.roles ?? []).map(r => <span key={r} className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded capitalize">{r}</span>)}
        </div>
      </button>
      {open && (
        <div className="px-5 pb-4 border-t border-slate-100 space-y-3 pt-3">
          {tmpl.subject_template && (
            <div><p className="text-xs font-semibold text-slate-500 mb-1">Subject</p>
              <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 font-mono">{tmpl.subject_template}</p>
            </div>
          )}
          <div><p className="text-xs font-semibold text-slate-500 mb-1">Body Template</p>
            <pre className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 overflow-x-auto whitespace-pre-wrap font-mono">{tmpl.body_template}</pre>
          </div>
          {tmpl.variables && (
            <div><p className="text-xs font-semibold text-slate-500 mb-1">Variables</p>
              <pre className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2">{JSON.stringify(tmpl.variables, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function NotificationManager() {
  const { data: templates, loading } = useNotificationTemplates();

  if (loading) return <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;
  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No notification templates configured</p>
        <p className="text-xs text-slate-400 mt-1">Add templates to <code className="bg-slate-100 px-1 rounded">notification_templates</code>.</p>
      </div>
    );
  }
  return <div className="space-y-3">{templates.map(t => <TemplateCard key={t.id} tmpl={t} />)}</div>;
}

// ─── Payment Product Renderer ─────────────────────────────────────────────────

interface BillingProduct {
  id: string; name: string; description: string | null; price_cents: number; currency: string;
  billing_cycle: string | null; features: unknown; is_active: boolean; tier: string | null;
}

export function PaymentProductRenderer({ onSelectPlan }: { onSelectPlan?: (id: string) => void }) {
  const [products, setProducts] = useState<BillingProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useState(() => {
    supabase.from('billing_products').select('*').eq('is_active', true).order('price_cents').then(({ data }) => {
      setProducts((data ?? []) as BillingProduct[]);
      setLoading(false);
    });
  });

  const formatPrice = (cents: number, currency: string) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);

  if (loading) return <div className="grid sm:grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="h-48 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No products configured</p>
        <p className="text-xs text-slate-400 mt-1">Add products to the <code className="bg-slate-100 px-1 rounded">billing_products</code> table.</p>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {products.map(product => {
        const feats = Array.isArray(product.features) ? product.features as string[] : [];
        const isPopular = product.tier === 'professional';
        return (
          <div key={product.id} className={`relative bg-white rounded-2xl border shadow-sm p-5 flex flex-col ${isPopular ? 'border-primary-500 ring-2 ring-primary-100' : 'border-slate-200'}`}>
            {isPopular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                Most Popular
              </div>
            )}
            <div className="mb-4">
              <p className="text-sm font-bold text-slate-800 capitalize">{product.name}</p>
              {product.description && <p className="text-xs text-slate-500 mt-0.5">{product.description}</p>}
            </div>
            <div className="mb-4">
              <span className="text-3xl font-black text-slate-900">{formatPrice(product.price_cents, product.currency)}</span>
              {product.billing_cycle && <span className="text-sm text-slate-400">/{product.billing_cycle}</span>}
            </div>
            {feats.length > 0 && (
              <ul className="space-y-1.5 mb-4 flex-1">
                {feats.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                    <CheckCircle2 size={12} className="text-success-500 shrink-0 mt-0.5" />{f}
                  </li>
                ))}
              </ul>
            )}
            <button
              onClick={() => onSelectPlan?.(product.id)}
              className={`w-full py-2.5 rounded-xl text-sm font-bold transition-colors ${isPopular ? 'bg-primary-600 hover:bg-primary-700 text-white' : 'border border-slate-200 hover:border-primary-300 text-slate-700 hover:text-primary-700'}`}
            >
              Select Plan
            </button>
          </div>
        );
      })}
    </div>
  );
}
