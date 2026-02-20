'use client';

import { useState, useCallback } from 'react';
import { formatTime12Hour, BLOCK_COLORS } from '@/lib/utils';
import type { TimeBlock as TimeBlockType } from '@/db/schema';
import { createTimeBlock, updateTimeBlock, deleteTimeBlock, recalculateDailyPlanStats } from '@/actions/daily';

const HOUR_HEIGHT = 60;
const START_HOUR = 7;
const END_HOUR = 19;
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;

interface TimelineProps {
  dailyPlanId: string;
  blocks: TimeBlockType[];
  onBlockUpdate: () => void;
}

export function Timeline({ dailyPlanId, blocks, onBlockUpdate }: TimelineProps) {
  const [dragging, setDragging] = useState<{ startMinutes: number; type: TimeBlockType['type'] } | null>(null);
  const [resizing, setResizing] = useState<{ block: TimeBlockType; startY: number } | null>(null);

  const minutesToY = useCallback((minutes: number) => {
    return ((minutes - START_HOUR * 60) / TOTAL_MINUTES) * (HOUR_HEIGHT * (END_HOUR - START_HOUR));
  }, []);

  const yToMinutes = useCallback((y: number) => {
    const minutes = Math.round((y / (HOUR_HEIGHT * (END_HOUR - START_HOUR))) * TOTAL_MINUTES + START_HOUR * 60);
    return Math.max(START_HOUR * 60, Math.min(END_HOUR * 60, minutes));
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.time-block')) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const startMinutes = Math.round(yToMinutes(y) / 15) * 15;
    
    setDragging({ startMinutes, type: 'deep' });
  };

  const handleMouseMove = () => {
    if (!dragging && !resizing) return;
  };

  const handleMouseUp = async (e: React.MouseEvent) => {
    if (dragging) {
      const rect = e.currentTarget.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const endMinutes = Math.round(yToMinutes(y) / 15) * 15;
      const duration = Math.max(15, endMinutes - dragging.startMinutes);
      const snapDuration = Math.round(duration / 15) * 15;

      if (snapDuration >= 15 && dragging.startMinutes + snapDuration <= END_HOUR * 60) {
        await createTimeBlock({
          dailyPlanId,
          label: 'New Block',
          type: dragging.type,
          startMinutes: dragging.startMinutes,
          durationMinutes: snapDuration,
        });
        await recalculateDailyPlanStats(dailyPlanId);
        onBlockUpdate();
      }
    }

    setDragging(null);
    setResizing(null);
  };

  const handleBlockDelete = async (blockId: string) => {
    await deleteTimeBlock(blockId);
    await recalculateDailyPlanStats(dailyPlanId);
    onBlockUpdate();
  };

  const handleTypeChange = async (block: TimeBlockType, newType: TimeBlockType['type']) => {
    await updateTimeBlock(block.id, { type: newType });
    await recalculateDailyPlanStats(dailyPlanId);
    onBlockUpdate();
  };

  const handleLabelChange = async (block: TimeBlockType, newLabel: string) => {
    await updateTimeBlock(block.id, { label: newLabel });
    onBlockUpdate();
  };

  const hours = [];
  for (let h = START_HOUR; h <= END_HOUR; h++) {
    hours.push(h);
  }

  const currentMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const showCurrentLine = currentMinutes >= START_HOUR * 60 && currentMinutes <= END_HOUR * 60;

  return (
    <div
      className="relative bg-white rounded-lg border border-stone-200 overflow-hidden cursor-crosshair select-none"
      style={{ height: HOUR_HEIGHT * (END_HOUR - START_HOUR) }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        setDragging(null);
        setResizing(null);
      }}
    >
      {/* Hour lines */}
      {hours.map((h) => (
        <div
          key={h}
          className="absolute left-0 right-0 border-t border-stone-100"
          style={{ top: (h - START_HOUR) * HOUR_HEIGHT }}
        >
          <span className="absolute left-2 -top-3 text-xs text-stone-400 font-mono">
            {formatTime12Hour(h * 60)}
          </span>
        </div>
      ))}

      {/* Current time line */}
      {showCurrentLine && (
        <div
          className="absolute left-0 right-0 border-t-2 border-red-400 z-10"
          style={{ top: minutesToY(currentMinutes) }}
        >
          <div className="absolute -left-1 -top-1.5 w-3 h-3 bg-red-400 rounded-full" />
        </div>
      )}

      {/* Time blocks */}
      {blocks.map((block) => {
        const colors = BLOCK_COLORS[block.type];
        return (
          <TimeBlockComponent
            key={block.id}
            block={block}
            colors={colors}
            onTypeChange={(type) => handleTypeChange(block, type)}
            onLabelChange={(label) => handleLabelChange(block, label)}
            onDelete={() => handleBlockDelete(block.id)}
          />
        );
      })}

      {/* Drag preview */}
      {dragging && (
        <div
          className="absolute left-12 right-4 bg-blue-100 border-2 border-blue-300 border-dashed rounded opacity-50"
          style={{
            top: minutesToY(dragging.startMinutes),
            height: HOUR_HEIGHT,
          }}
        />
      )}
    </div>
  );
}

interface TimeBlockComponentProps {
  block: TimeBlockType;
  colors: typeof BLOCK_COLORS[keyof typeof BLOCK_COLORS];
  onTypeChange: (type: TimeBlockType['type']) => void;
  onLabelChange: (label: string) => void;
  onDelete: () => void;
}

function TimeBlockComponent({ block, colors, onTypeChange, onLabelChange, onDelete }: TimeBlockComponentProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(block.label);
  const [showMenu, setShowMenu] = useState(false);

  const top = ((block.startMinutes - START_HOUR * 60) / TOTAL_MINUTES) * (HOUR_HEIGHT * (END_HOUR - START_HOUR));
  const height = (block.durationMinutes / TOTAL_MINUTES) * (HOUR_HEIGHT * (END_HOUR - START_HOUR));

  return (
    <div
      className={`time-block absolute left-12 right-4 ${colors.bg} border-l-4 ${colors.border} ${colors.text} rounded-r shadow-sm overflow-hidden group`}
      style={{ top, height }}
      onClick={() => setShowMenu(!showMenu)}
    >
      <div className="p-2 h-full flex flex-col">
        {isEditing ? (
          <input
            type="text"
            value={editLabel}
            onChange={(e) => setEditLabel(e.target.value)}
            onBlur={() => {
              onLabelChange(editLabel);
              setIsEditing(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onLabelChange(editLabel);
                setIsEditing(false);
              }
            }}
            className="bg-transparent border-b border-current outline-none text-sm font-medium w-full"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span
            className="text-sm font-medium truncate cursor-text"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
          >
            {block.label}
          </span>
        )}
        <span className="text-xs font-mono opacity-70 mt-auto">
          {formatTime12Hour(block.startMinutes)} - {formatTime12Hour(block.startMinutes + block.durationMinutes)}
        </span>
      </div>

      {/* Context menu */}
      {showMenu && (
        <div
          className="absolute top-full left-0 mt-1 bg-white border border-stone-200 rounded-lg shadow-lg py-1 z-20 min-w-[120px]"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="w-full px-3 py-1.5 text-left text-sm hover:bg-stone-100"
            onClick={() => {
              setIsEditing(true);
              setShowMenu(false);
            }}
          >
            Edit label
          </button>
          <div className="border-t border-stone-100 my-1" />
          {(['deep', 'shallow', 'meeting', 'break'] as const).map((type) => (
            <button
              key={type}
              className={`w-full px-3 py-1.5 text-left text-sm hover:bg-stone-100 ${block.type === type ? 'font-medium' : ''}`}
              onClick={() => {
                onTypeChange(type);
                setShowMenu(false);
              }}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)} work
            </button>
          ))}
          <div className="border-t border-stone-100 my-1" />
          <button
            className="w-full px-3 py-1.5 text-left text-sm text-red-600 hover:bg-red-50"
            onClick={() => {
              onDelete();
              setShowMenu(false);
            }}
          >
            Delete
          </button>
        </div>
      )}

      {/* Resize handle */}
      <div
        className="time-block-resize-handle"
        onMouseDown={(e) => {
          e.stopPropagation();
        }}
      />
    </div>
  );
}
