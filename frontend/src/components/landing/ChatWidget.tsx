import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../Logo";
import { Icon } from "../Icon";
import { api, ApiError } from "../../lib/api";
import type { AskResponse } from "../../lib/types";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  response?: AskResponse;
  error?: boolean;
}

let counter = 0;
const uid = () => `chat-${++counter}`;

const GREETING: ChatMessage = {
  id: uid(),
  role: "bot",
  text: "Kumusta! 👋 Ask me anything about Iloilo City government services.",
};

const STARTERS = [
  "What do I need for a barangay clearance?",
  "How much is an NBI clearance?",
  "Where do I renew a business permit?",
  "Can I ask in Hiligaynon?",
];

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastServiceId, setLastServiceId] = useState<string | null>(null);
  const [showConsent, setShowConsent] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  function scrollToEnd() {
    queueMicrotask(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }));
  }

  async function send(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setInput("");
    setMessages((m) => [...m, { id: uid(), role: "user", text: q }]);
    scrollToEnd();
    try {
      const r = await api.ask(q, lastServiceId, null);
      if (r.type === "answer") setLastServiceId(r.service.id);
      setMessages((m) => [...m, { id: uid(), role: "bot", text: r.intro, response: r }]);
    } catch (err) {
      setMessages((m) => [...m, { id: uid(), role: "bot", text: (err as ApiError).message, error: true }]);
    } finally {
      setBusy(false);
      scrollToEnd();
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    send(input);
  }

  return (
    <div className="chat-widget">
      {open && (
        <div className="chat-widget-panel" role="dialog" aria-label="GovPath Assistant">
          <div className="chat-widget-header">
            <span className="chat-widget-brand">
              <LogoMark size={26} />
              GovPath Assistant
              <em className="chat-widget-beta">BETA</em>
            </span>
            <button type="button" className="icon-btn" aria-label="Close chat" onClick={() => setOpen(false)}>
              <Icon name="x" size={18} />
            </button>
          </div>
          <div className="chat-widget-messages" ref={listRef}>
            {messages.map((m) => (
              <div key={m.id} className={`chat-bubble chat-bubble-${m.role}${m.error ? " chat-bubble-error" : ""}`}>
                <p>{m.text}</p>
                {m.response?.type === "answer" && (
                  <div className="chat-bubble-card">
                    <strong>{m.response.service.title}</strong>
                    <span>{m.response.service.headline.fee} · {m.response.service.headline.time}</span>
                    <Link to={`/ask?service=${encodeURIComponent(m.response.service.id)}`}>
                      View full details <Icon name="arrow" size={14} />
                    </Link>
                  </div>
                )}
                {m.response && m.response.type !== "answer" && m.response.suggestions.length > 0 && (
                  <div className="chat-bubble-suggestions">
                    {m.response.suggestions.map((s) => (
                      <button key={s} type="button" onClick={() => send(s)}>{s}</button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="chat-bubble chat-bubble-bot chat-bubble-typing" aria-label="GovPath is typing">
                <span />
                <span />
                <span />
              </div>
            )}
            {messages.length === 1 && !busy && (
              <div className="chat-starters">
                {STARTERS.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)}>{s}</button>
                ))}
              </div>
            )}
          </div>
          <p className="chat-widget-powered">
            <LogoMark size={14} /> Powered by GovPath
          </p>
          {showConsent && (
            <div className="chat-widget-consent">
              <p>
                Answers are matched from the official service reference and can be incomplete or outdated.
                <strong> Confirm with the agency before acting on them.</strong>
              </p>
              <button type="button" aria-label="Dismiss" onClick={() => setShowConsent(false)}>
                <Icon name="x" size={14} />
              </button>
            </div>
          )}
          <form className="chat-widget-input" onSubmit={submit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about a service, fee, or office…"
              aria-label="Your question"
              disabled={busy}
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send">
              <Icon name="send" size={16} />
            </button>
          </form>
        </div>
      )}
      <div className="chat-widget-launcher">
        {!open && <span className="chat-widget-label">Ask GovPath Assistant</span>}
        <button
          type="button"
          className="chat-widget-fab"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Close chat" : "Open chat"}
          aria-expanded={open}
          data-open={open || undefined}
        >
          <Icon name={open ? "x" : "chat"} size={22} />
        </button>
      </div>
    </div>
  );
}
