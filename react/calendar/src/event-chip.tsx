import type { CSSProperties, DragEvent, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { useHubOverflowTooltip, useHubTooltip } from 'react-hub-ui-utils';
import type { CalendarEvent } from '../../../projects/calendar/src/lib/models/calendar-event';

/** What every event of one calendar does, whichever view draws it. */
export interface EventActions<T> {
	draggable: boolean;
	click(event: CalendarEvent<T>, e: MouseEvent): void;
	keyDown(event: CalendarEvent<T>, e: KeyboardEvent): void;
	dragStart(event: CalendarEvent<T>, e: DragEvent): void;
	dragEnd(): void;
}

export interface EventChipProps<T> {
	/** The event the chip stands for. */
	event: CalendarEvent<T>;
	/** What it does when it is used. */
	actions: EventActions<T>;
	/** Classes of the chip. */
	className?: string;
	/** Place of the chip on the hour ruler. */
	style?: CSSProperties;
	/** Accessible name. */
	label: string;
	/** Text shown while the title is cut. */
	tooltip: string;
	/** What the chip draws. */
	children: ReactNode;
}

/** An event as a button that can be dragged. */
export function EventChip<T>({ event, actions, className, style, label, tooltip, children }: EventChipProps<T>) {
	const overflow = useHubOverflowTooltip<HTMLDivElement>(tooltip, { measure: '.hub-calendar__event-title' });
	return (
		<div
			{...overflow}
			className={className}
			style={style}
			role="button"
			tabIndex={0}
			aria-label={label}
			draggable={actions.draggable}
			onClick={(e) => actions.click(event, e)}
			onKeyDown={(e) => actions.keyDown(event, e)}
			onDragStart={(e) => actions.dragStart(event, e)}
			onDragEnd={actions.dragEnd}
		>
			{children}
		</div>
	);
}

export interface MoreChipProps {
	/** Accessible name: the count and the events of the day. */
	label: string;
	/** The events of the day, one per line. */
	tooltip: string;
	/** The visible count. */
	children: ReactNode;
}

/** The "+N more" note of a full month cell. */
export function MoreChip({ label, tooltip, children }: MoreChipProps) {
	const hover = useHubTooltip<HTMLSpanElement>(tooltip);
	return (
		<span {...hover} className="hub-calendar__more" role="note" aria-label={label}>
			{children}
		</span>
	);
}
