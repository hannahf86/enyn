"use client";

import { useEffect, useId, useOptimistic, useRef, useState, useTransition } from "react";
import {
  DndContext, PointerSensor, closestCorners, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, rectSortingStrategy, useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CARDS, type CardId } from "@/lib/cards";

const SPAN: Record<string, string> = {
  full: "lg:col-span-3",
  wide: "lg:col-span-2",
  narrow: "lg:col-span-1",
};

const title = (id: string | number) =>
  CARDS.find((c) => c.id === id)?.title ?? String(id);

function Sortable({
  id, span, onNudge, children,
}: {
  id: CardId;
  span: string;
  onNudge: (id: CardId, by: -1 | 1) => void;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      // Cards in a row end level, whatever is in them. The grid item
      // already stretches; it is the card inside that stopped at its own
      // content, so the card is told to fill it and to lay itself out as
      // a column — which is what lets an empty state centre and a total
      // row sit at the foot.
      //
      // Scoped to this grid on purpose. The same two classes on `Card`
      // itself reached every screen, and on /finances the cash-flow card
      // went from 587px to 1192 because a chart that had always carried
      // a harmless `flex-1` suddenly had a flex parent to grow into.
      className={`group relative ${SPAN[span]} h-full [&>section]:flex [&>section]:h-full [&>section]:flex-col ${isDragging ? "z-10 opacity-80" : ""}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Move ${title(id)}. Use the arrow keys.`}
        onKeyDown={(e) => {
          // Arrow keys move the card one place, full stop.
          //
          // dnd-kit's keyboard sensor works out where to go from the
          // geometry, which is fine in a uniform grid and wrong in this
          // one: the cards are three different widths, so a single press
          // could jump three places or do nothing at all depending on
          // what happened to be adjacent. Counting positions is both
          // predictable and the thing a person actually means.
          const by = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1
                   : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
                   : 0;
          if (!by) return;
          e.preventDefault();
          e.stopPropagation();
          onNudge(id, by as -1 | 1);
        }}
        className="absolute top-3 right-3 z-10 cursor-grab rounded-md p-2 text-muted opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
      >
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="currentColor">
          <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
          <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
          <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
        </svg>
      </button>
      {children}
    </div>
  );
}

export function DashboardGrid({
  order, cards, save,
}: {
  order: CardId[];
  cards: Record<CardId, React.ReactNode>;
  save: (order: CardId[]) => Promise<void>;
}) {
  const [, startTransition] = useTransition();
  const [saved, setSaved] = useState(order);
  const [lastFromServer, setLastFromServer] = useState(order);
  const [failed, setFailed] = useState(false);
  const [said, say] = useState("");
  const liveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The drop lands immediately; the write catches up. A card that springs
  // back while a round trip finishes feels broken even when it worked.
  const [shown, move] = useOptimistic(saved, (_prev: CardId[], next: CardId[]) => next);

  // When the server sends a different order — a reload, another tab —
  // take it. Adjusting during render rather than in an effect, because
  // an effect would paint the stale order first and then correct it.
  if (order !== lastFromServer) {
    setLastFromServer(order);
    setSaved(order);
  }

  useEffect(() => () => { if (liveTimer.current) clearTimeout(liveTimer.current); }, []);

  // Six pixels of travel before a drag begins, so clicking a link inside
  // a card is still a click.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function commit(next: CardId[]) {
    startTransition(async () => {
      move(next);
      setSaved(next);
      try {
        await save(next);
      } catch {
        // The move stands either way. Losing the arrangement on the next
        // reload is a small disappointment; throwing here would unmount
        // the dashboard and lose the whole screen over a failed write.
        setFailed(true);
      }
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = shown.indexOf(active.id as CardId);
    const to = shown.indexOf(over.id as CardId);
    if (from < 0 || to < 0) return;
    commit(arrayMove(shown, from, to));
  }

  function onNudge(id: CardId, by: -1 | 1) {
    const from = shown.indexOf(id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= shown.length) return;
    commit(arrayMove(shown, from, to));
    say(`${title(id)}, position ${to + 1} of ${shown.length}.`);
    if (liveTimer.current) clearTimeout(liveTimer.current);
    liveTimer.current = setTimeout(() => say(""), 4000);
  }

  return (
    <DndContext
      id={useId()}
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragEnd={onDragEnd}
    >
      {failed ? (
        <p role="status" className="mb-4 text-body text-amber">
          Couldn’t save where you put these — they’ll be back as they were
          next time you load the page.
        </p>
      ) : null}

      {/* Moving a card is invisible to a screen reader otherwise. */}
      <p aria-live="polite" className="sr-only">{said}</p>

      <SortableContext items={shown} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-3">
          {shown.map((id) => (
            <Sortable
              key={id}
              id={id}
              span={CARDS.find((c) => c.id === id)?.span ?? "narrow"}
              onNudge={onNudge}
            >
              {cards[id]}
            </Sortable>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
