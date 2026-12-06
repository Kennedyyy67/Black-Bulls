import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import type { ConversationMeta } from "../lib/conversations";

export function AskSidebar({
  open,
  conversations,
  currentId,
  sourceCount,
  onNewConversation,
  onSelect,
  onClose,
}: {
  open: boolean;
  conversations: ConversationMeta[];
  currentId: string;
  sourceCount: number | null;
  onNewConversation: () => void;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <aside className={`ask-sidebar ${open ? "is-open" : ""}`} aria-label="Conversations">
      <div className="ask-sidebar-top">
        <button type="button" className="ask-sidebar-close" onClick={onClose} aria-label="Close sidebar">
          <Icon name="x" size={18} />
        </button>
      </div>

      <button type="button" className="ask-sidebar-new" onClick={onNewConversation}>
        <Icon name="plus" size={16} /> New conversation
      </button>

      <a href="#services" className="ask-sidebar-sources">
        <Icon name="layers" size={16} />
        <span>Knowledge sources</span>
        <span className="ask-sidebar-count">{sourceCount ?? "…"}</span>
      </a>

      <div className="ask-sidebar-history">
        <span className="ask-sidebar-label">Conversations</span>
        {conversations.length === 0 ? (
          <p className="ask-sidebar-empty">Your questions will show up here.</p>
        ) : (
          <ul>
            {conversations.map((c) => (
              <li key={c.id}>
                <button type="button" className={c.id === currentId ? "is-current" : ""} onClick={() => onSelect(c.id)}>
                  <Icon name="chat" size={14} />
                  <span>{c.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="ask-sidebar-foot">
        <a
          className="ask-sidebar-about"
          href="https://github.com/mattnotfound11/Black-Bulls/issues"
          target="_blank"
          rel="noreferrer"
        >
          <Icon name="help" size={15} /> Contact developers
        </a>
        <Link to="/#about" className="ask-sidebar-about">
          <Icon name="info" size={15} /> About GovPath
        </Link>
        <div className="ask-sidebar-brand">
          <img src="/images/iloilo-city-badge.webp" alt="Iloilo City" width="1170" height="418" loading="lazy" />
          <span>An independent project for Iloilo City</span>
        </div>
      </div>
    </aside>
  );
}
