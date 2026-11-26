import React, { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { ProductIntelligence } from '../types';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  bullets?: string[];
  recommendedActions?: string[];
}

interface Props {
  product: ProductIntelligence;
}

const SUGGESTED_PROMPTS = [
  'Why are my sales declining?',
  'Which product should I reorder?',
  'Compare my product with top competitors',
  'Which products have the highest profit?',
  'What are the biggest customer complaints?',
];

export const CopilotTab: React.FC<Props> = ({ product }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: `Hi! I'm SellerSphere AI Copilot. I connect your sales, inventory, review sentiment, listing quality, and competitor pricing for ${product.sku} and your full catalog. Ask me anything!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const askCopilot = async (queryText: string) => {
    if (!queryText.trim()) return;
    setMessages((prev) => [...prev, { role: 'user', text: queryText }]);
    setInput('');
    setLoading(true);
    try {
      const resp = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryText, selectedSkuId: product.id }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: data.answer,
            bullets: data.bullets,
            recommendedActions: data.recommendedActions,
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minBlockSize: '540px' }}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2 className="card-title">
          <Bot size={18} color="var(--primary)" />
          AI Seller Copilot (Grounded in Live Catalog Data)
        </h2>
        <span className="badge badge-indigo">Active Context: {product.sku}</span>
      </div>

      <div className="pill-list">
        {SUGGESTED_PROMPTS.map((p) => (
          <button key={p} type="button" className="btn" style={{ fontSize: '0.78rem' }} onClick={() => askCopilot(p)}>
            <Sparkles size={13} color="var(--primary)" /> {p}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.85rem', overflowY: 'auto', padding: '0.5rem 0' }}>
        {messages.map((m, idx) => (
          <div
            key={idx}
            className="bullet-item"
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxInlineSize: '85%',
              background: m.role === 'user' ? 'var(--primary-soft)' : 'var(--bg-subtle)',
              borderColor: m.role === 'user' ? 'rgba(79, 70, 229, 0.3)' : 'var(--border)',
            }}
          >
            <div style={{ fontWeight: 600, fontSize: '0.76rem', color: 'var(--text-dim)', marginBottom: '0.25rem' }}>
              {m.role === 'user' ? 'You' : 'SellerSphere AI'}
            </div>
            <div style={{ fontSize: '0.88rem' }}>{m.text}</div>
            {m.bullets && m.bullets.length > 0 && (
              <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.15rem', fontSize: '0.83rem' }}>
                {m.bullets.map((b, i) => (
                  <li key={i} style={{ marginBottom: '0.2rem' }}>{b}</li>
                ))}
              </ul>
            )}
            {m.recommendedActions && m.recommendedActions.length > 0 && (
              <div style={{ marginTop: '0.55rem', paddingTop: '0.45rem', borderTop: '1px solid var(--border)', fontSize: '0.82rem' }}>
                <strong style={{ color: 'var(--emerald)' }}>Recommended Actions:</strong>
                <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.15rem' }}>
                  {m.recommendedActions.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              </div>
            )}
          </div>
        ))}
        {loading && <div className="muted" style={{ fontSize: '0.83rem' }}>Analyzing sales, inventory, reviews &amp; pricing…</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          askCopilot(input);
        }}
        style={{ display: 'flex', gap: '0.6rem' }}
      >
        <input
          className="text-input"
          style={{ flex: 1 }}
          placeholder="Ask about sales drops, reorder quantities, competitor prices, or review gaps..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
          <Send size={15} /> Ask
        </button>
      </form>
    </div>
  );
};
