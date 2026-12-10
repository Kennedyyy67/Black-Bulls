import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { Icon, Spinner } from "../components/Icon";
import { checklistDone, requiredProgress } from "../components/AnswerCard";
import { SavedCard } from "../components/saved/SavedCard";
import { api, ApiError } from "../lib/api";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";
import { fill } from "../lib/i18n";
import { usePageText } from "../components/pageText";
import type { ChecklistItem, Office } from "../lib/types";
import { useRecordText } from "../lib/recordText";

/** how long Undo is offered after a checklist is removed */
const UNDO_MS = 6000;

/** Saved checklists: totals at the top, then one card per service that opens into what to bring and how to get it. */
export default function Checklist() {
  const { user, ready, checklist, setChecklist } = useSession();
  const toast = useToast();
  const p = usePageText();
  const rt = useRecordText();
  const [halls, setHalls] = useState<Office[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<ChecklistItem | null>(null);
  const timer = useRef<number | null>(null);
  /** the delete in flight, so Undo puts the checklist back only after it has gone */
  const deleting = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    api
      .offices()
      .then((d) => setHalls(d.offices.filter((o) => o.kind === "barangay")))
      .catch(() => setHalls([]));
  }, []);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  // unfinished first, so what still needs work is on top
  const items = useMemo(
    () =>
      checklist
        .filter((c) => c.serviceId !== removed?.serviceId)
        .sort((a, b) => Number(checklistDone(a.service, a.checked)) - Number(checklistDone(b.service, b.checked))),
    [checklist, removed],
  );

  // open the first unfinished one on arrival
  useEffect(() => {
    if (openId === null && items.length) setOpenId(items[0].serviceId);
  }, [items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) {
    return (
      <div className="page saved">
        <AppHeader />
        <main className="saved-main">
          <p className="saved-loading">
            <Spinner size={22} /> {p.loading}
          </p>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page saved">
        <AppHeader />
        <main className="saved-main">
          <div className="saved-empty">
            <span className="saved-empty-icon" aria-hidden="true">
              <Icon name="bookmark" size={26} />
            </span>
            <h1>{p.yourSaved}</h1>
            <p>{p.logInLead}</p>
            <div className="saved-empty-acts">
              <Link to="/auth?next=%2Fchecklist" className="saved-btn saved-btn-primary">
                {p.logIn}
              </Link>
              <Link to="/ask" className="saved-btn saved-btn-ghost">
                <Icon name="arrow-left" size={17} /> {p.backToChat}
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const toggle = async (item: ChecklistItem, label: string) => {
    const has = item.checked.includes(label);
    const checked = has ? item.checked.filter((x) => x !== label) : [...item.checked, label];
    const before = checklist;
    setChecklist(checklist.map((c) => (c.serviceId === item.serviceId ? { ...c, checked } : c)));
    try {
      const { items: next } = await api.updateChecklist(item.serviceId, { checked });
      setChecklist(next);
    } catch (err) {
      toast((err as ApiError).message, "error");
      setChecklist(before);
    }
  };

  // Removed on the server at once, so a reload or a closed tab can't bring it back; Undo saves it again, ticks and hall included.
  const remove = (item: ChecklistItem) => {
    if (timer.current) window.clearTimeout(timer.current);
    setRemoved(item);
    if (openId === item.serviceId) setOpenId(null);
    timer.current = window.setTimeout(() => setRemoved(null), UNDO_MS);
    deleting.current = api
      .removeFromChecklist(item.serviceId)
      .then(({ items }) => setChecklist(items))
      .catch((err) => {
        toast((err as ApiError).message, "error");
        setRemoved(null); // it is still saved, so it shows again
        throw err;
      });
  };

  const undo = async () => {
    const item = removed;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setRemoved(null);
    if (!item) return;
    try {
      await deleting.current;
    } catch {
      return; // the delete failed, so it was never gone
    }
    try {
      let { items: next } = await api.saveToChecklist(item.serviceId, item.barangayId ?? null);
      if (item.checked.length) ({ items: next } = await api.updateChecklist(item.serviceId, { checked: item.checked }));
      setChecklist(next);
    } catch (err) {
      toast((err as ApiError).message, "error");
    }
  };

  const readyCount = items.filter((c) => checklistDone(c.service, c.checked)).length;
  const stillNeed = items.reduce((n, c) => {
    const p = requiredProgress(c.service, c.checked);
    return n + (p.total - p.have);
  }, 0);
  const hallFor = (c: ChecklistItem) => (c.barangayId ? halls.find((h) => h.id === c.barangayId) ?? null : null);

  return (
    <div className="page saved">
      <AppHeader />
      <main className="saved-main">
        <div className="saved-head">
          <div>
            <h1>{p.savedChecklists}</h1>
            <p>{p.savedLead}</p>
          </div>
          <Link to="/ask" className="saved-btn saved-btn-ghost saved-back">
            <Icon name="arrow-left" size={17} /> {p.backToChat}
          </Link>
        </div>

        {items.length > 0 && (
          <dl className="saved-stats">
            <div>
              <dt>{p.saved}</dt>
              <dd>{items.length}</dd>
              <span>{items.length === 1 ? p.checklistOne : p.checklistMany}</span>
            </div>
            <div className="is-ok">
              <dt>{p.readyToGo}</dt>
              <dd>{readyCount}</dd>
              <span>{fill(p.ofN, { n: items.length })}</span>
            </div>
            <div className={stillNeed ? "is-todo" : "is-ok"}>
              <dt>{p.stillToGet}</dt>
              <dd>{stillNeed}</dd>
              <span>{stillNeed === 1 ? p.docOne : p.docMany}</span>
            </div>
          </dl>
        )}

        {items.length === 0 ? (
          <div className="saved-empty">
            <span className="saved-empty-icon" aria-hidden="true">
              <Icon name="bookmark" size={26} />
            </span>
            <h2>{p.nothingSaved}</h2>
            <p>{p.nothingLead}</p>
            <div className="saved-empty-acts">
              <Link to="/ask" className="saved-btn saved-btn-primary">
                <Icon name="chat" size={17} /> {p.askQuestion}
              </Link>
            </div>
          </div>
        ) : (
          <div className="saved-list">
            {items.map((item) => (
              <SavedCard
                key={item.serviceId}
                item={item}
                hall={hallFor(item)}
                open={openId === item.serviceId}
                onOpen={() => setOpenId((id) => (id === item.serviceId ? null : item.serviceId))}
                onToggle={(label) => void toggle(item, label)}
                onRemove={() => remove(item)}
              />
            ))}
          </div>
        )}

        {removed && (
          <div className="saved-undo" role="status">
            <span>{fill(p.removed, { name: rt(removed.service.shortTitle) })}</span>
            <button type="button" onClick={() => void undo()}>
              {p.undo}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
