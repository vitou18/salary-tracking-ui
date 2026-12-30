import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type ScreenReaderInstructions,
} from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/ui';
import { cn } from '@/lib/cn';

/**
 * The drag-to-sort shell around the active category list.
 *
 * Keyboard first, not as an afterthought: a drag that only works with a pointer is a feature half
 * the people cannot use, and this app runs axe over every screen. `KeyboardSensor` gives the
 * handle space-to-lift, arrows-to-move, space-to-drop, and the announcements below are what a
 * screen reader actually says while that happens -- so they are translated like any other string.
 *
 * Movement is locked to the vertical axis and to the list, because a category can only be above or
 * below another one; letting the row wander sideways only makes the drop target harder to judge.
 */

export function SortableCategories({
  ids,
  names,
  onReorder,
  children,
}: {
  ids: string[];
  /** For the announcements: the id → name of the thing being moved. */
  names: Record<string, string>;
  onReorder: (ids: string[]) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();

  const sensors = useSensors(
    // 6 px before a press becomes a drag, so tapping Edit on a row is still a tap -- on a phone
    // every tap moves a pixel or two, and without this the buttons stop working.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const nameOf = (id: string | number | undefined) => names[String(id)] ?? '';
  const positionOf = (id: string | number | undefined) => ids.indexOf(String(id)) + 1;

  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      t('categories.reorderLifted', {
        name: nameOf(active.id),
        position: positionOf(active.id),
        count: ids.length,
      }),
    onDragOver: ({ active, over }) =>
      over
        ? t('categories.reorderMoved', {
            name: nameOf(active.id),
            position: positionOf(over.id),
            count: ids.length,
          })
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? t('categories.reorderDropped', {
            name: nameOf(active.id),
            position: positionOf(over.id),
            count: ids.length,
          })
        : undefined,
    onDragCancel: ({ active }) => t('categories.reorderCancelled', { name: nameOf(active.id) }),
  };

  const instructions: ScreenReaderInstructions = {
    draggable: t('categories.reorderHint'),
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(ids, from, to));
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      accessibility={{ announcements, screenReaderInstructions: instructions }}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/**
 * One draggable row. The handle alone starts a drag, not the whole row: the row carries Edit and
 * Delete, and a row-wide drag would swallow those on touch.
 */
export function SortableRow({
  id,
  label,
  children,
}: {
  id: string;
  /** Names the thing being moved, e.g. "Reorder Food". */
  label: string;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-3 bg-surface px-5 py-4 sm:gap-4',
        // Lifted rows sit above their neighbours and lose the divider, so the gap reads as the
        // hole the row came out of.
        isDragging && 'relative z-10 rounded-control shadow-lg',
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        aria-label={label}
        className="-ml-1 cursor-grab touch-none rounded-control p-1 text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <Icon name="drag" size={20} />
      </button>
      {children}
    </li>
  );
}
