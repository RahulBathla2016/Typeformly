"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/menus";
import { TYPE_META, TYPE_ORDER } from "@/lib/builder-meta";
import type { QType, Question } from "@/lib/respondent-api";
import { cn } from "@/lib/utils";

interface Props {
  questions: Question[];
  selectedId: string | null;
  errors: Record<string, string>;
  onSelect: (id: string) => void;
  onReorder: (ids: string[]) => void;
  onAdd: (type: QType) => void;
}

function Row({ q, index, selected, error, onSelect }: { q: Question; index: number; selected: boolean; error: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: q.id });
  const Icon = TYPE_META[q.type].icon;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center rounded-control",
        selected ? "bg-accent-soft" : "hover:bg-bg-hover",
        isDragging && "relative z-10 bg-bg shadow-md",
      )}
    >
      <button
        type="button"
        aria-label={`Drag to reorder question ${index + 1}`}
        className="grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center text-ink-muted hover:text-ink"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected}
        className="flex h-9 min-w-0 flex-1 items-center gap-2 pr-2 text-left"
      >
        <Icon className={cn("h-4 w-4 shrink-0", selected ? "text-accent" : "text-ink-muted")} aria-hidden />
        <span className="w-4 shrink-0 text-[12px] tabular-nums text-ink-muted">{index + 1}</span>
        <span className={cn("truncate", !q.title.trim() && "italic text-ink-muted", selected && "font-medium")}>
          {q.title.trim() || "Untitled question"}
        </span>
        {error && <span className="ml-auto h-2 w-2 shrink-0 rounded-pill bg-danger" aria-label="Needs attention" />}
      </button>
    </li>
  );
}

export function QuestionList({ questions, selectedId, errors, onSelect, onReorder, onAdd }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = questions.map((q) => q.id);
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };

  return (
    <div className="flex flex-col gap-3">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-0.5">
            {questions.map((q, i) => (
              <Row
                key={q.id}
                q={q}
                index={i}
                selected={q.id === selectedId}
                error={!!errors[q.id]}
                onSelect={() => onSelect(q.id)}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" className="w-full" iconLeft={<Plus className="h-4 w-4" />}>
            Add question
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {TYPE_ORDER.map((t) => {
            const Icon = TYPE_META[t].icon;
            return (
              <DropdownMenuItem key={t} onSelect={() => onAdd(t)}>
                <Icon className="h-4 w-4 text-ink-muted" aria-hidden />
                {TYPE_META[t].label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
