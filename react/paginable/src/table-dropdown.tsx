import {
	forwardRef,
	useContext,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
	type CSSProperties,
	type HTMLAttributes,
	type Ref
} from 'react';
import {
	HubHost,
	hubClassNames,
	isHubSubscribable,
	resolveHubAccent,
	useHubEvent,
	useHubLayoutEffect,
	useHubOutlet,
	useHubUnwrapAsync,
	type HubOutletEntry
} from 'react-hub-ui-utils';
import { tableDropdownOptions } from '../../../projects/paginable/src/lib/components/paginable-table-dropdown/table-dropdown.logic';
import type { TableRowEvent } from '../../../projects/paginable/src/lib/interfaces/table-row-event';
import { actionClasses } from '../../../projects/paginable/src/lib/utils/action-classes';
import { rowFlag } from '../../../projects/paginable/src/lib/utils/row-flag';
import { iconGlyph } from './icon';
import type { PaginableActionButton, PaginableTableDropdown } from './interfaces';
import { HUB_TABLE_TOOLTIP_ADAPTER, useHubTableTooltip } from './table-tooltip';

/** Props of {@link HubPaginableTableDropdown}. */
export interface HubPaginableTableDropdownProps<T = any> extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** The row the actions act on. */
	row?: TableRowEvent<T>;
	/** The actions of the menu and how its button looks. @default { buttons: [] } */
	options?: PaginableTableDropdown;
	/** Where the menu is painted. With `null`, inside the component. @default 'body' */
	appendTo?: HTMLElement | 'body' | null;
	/** Whether the button is disabled. @default false */
	disabled?: boolean;
}

/** What the `ref` of a row dropdown gives. */
export interface HubPaginableTableDropdownHandle<T = any> {
	element: HTMLElement | null;
	/** Closes the menu when the click happened outside the component. */
	clickOut(event: MouseEvent): void;
	toggle(): void;
	close(): void;
	executeDropdownAction(action: PaginableActionButton<T>): void;
}

interface Place {
	top: number;
	left: number;
}

const NONE: PaginableTableDropdown = { buttons: [] };

/** One entry of the menu, or nothing on a row that does not offer it. */
function DropdownItem<T>({
	action,
	row,
	onSelect
}: {
	action: PaginableActionButton<T>;
	row: TableRowEvent<T> | undefined;
	onSelect: (action: PaginableActionButton<T>) => void;
}) {
	const hidden = useHubUnwrapAsync(rowFlag(action.hidden, row));
	const disabled = useHubUnwrapAsync(rowFlag(action.disabled, row));
	const tooltip = useHubTableTooltip<HTMLButtonElement>(useHubUnwrapAsync(action.title ?? ''));
	const label = useHubUnwrapAsync(action.label ?? '');
	if (hidden) return null;
	return (
		<button
			className={hubClassNames(
				'hub-table-dropdown__item',
				...actionClasses(action.classlist, 'hub-table-dropdown__', 'hub-table-dropdown__item--default')
			)}
			type="button"
			disabled={!!disabled}
			ref={tooltip.ref}
			onClick={() => onSelect(action)}
		>
			<div className="hub-table-dropdown__item-content">
				<HubHost as="ng-hub-ui-icon" className="hub-table-dropdown__item-icon">
					{iconGlyph(action.icon)}
				</HubHost>
				{action.label && <span className="hub-table-dropdown__item-label">{label}</span>}
			</div>
		</button>
	);
}

function TableDropdownInner<T>(
	{ row, options: given = NONE, appendTo = 'body', disabled = false, ...rest }: HubPaginableTableDropdownProps<T>,
	ref: Ref<HubPaginableTableDropdownHandle<T>>
) {
	const options = tableDropdownOptions(given);
	const element = useRef<HTMLElement>(null);
	const adapter = useContext(HUB_TABLE_TOOLTIP_ADAPTER);
	const outlet = useHubOutlet();
	const entry = useRef<HubOutletEntry | null>(null);
	const [place, setPlace] = useState<Place | null>(null);
	const open = useRef(false);
	const shown = place !== null;

	const close = useHubEvent(() => {
		open.current = false;
		setPlace(null);
	});
	const toggle = useHubEvent(() => {
		if (open.current) return close();
		const rect = element.current!.querySelector('button')!.getBoundingClientRect();
		open.current = true;
		setPlace({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX });
	});
	const clickOut = useHubEvent((event: MouseEvent) => {
		if (!element.current!.contains(event.target as Node) && open.current) close();
	});

	const execute = useHubEvent((action: PaginableActionButton<T>) => {
		const handler = action.handler as ((event: TableRowEvent<T>) => void) | undefined;
		if (!row || !handler) return;
		/* The menu closes on the click before the browser's `disabled` has anything to say. */
		let refused: unknown = rowFlag(action.disabled, row);
		if (isHubSubscribable(refused)) {
			const stream = refused;
			refused = false;
			stream.subscribe((value) => (refused = value)).unsubscribe();
		}
		if (!refused) handler(row);
	});

	useImperativeHandle(ref, () => ({
		get element() {
			return element.current;
		},
		clickOut,
		toggle,
		close,
		executeDropdownAction: execute
	}));

	useEffect(() => {
		document.addEventListener('click', clickOut);
		return () => document.removeEventListener('click', clickOut);
	}, [clickOut]);

	const menu = (at: Place) => (
		<HUB_TABLE_TOOLTIP_ADAPTER.Provider value={adapter}>
			<div
				className={`hub-table-dropdown__menu hub-glass-surface hub-table-dropdown__menu--${options.position} hub-table-dropdown__menu--open`}
				style={{
					right: options.position === 'end' || options.position === 'right' ? 0 : 'initial',
					position: 'absolute',
					zIndex: 1050,
					...at
				}}
			>
				{options.buttons.map((action, index) => (
					<DropdownItem key={index} action={action} row={row} onSelect={execute} />
				))}
			</div>
		</HUB_TABLE_TOOLTIP_ADAPTER.Provider>
	);

	/* The menu is painted by the outlet, so its clicks do not climb to the row in React either. */
	useHubLayoutEffect(() => {
		if (!place) {
			entry.current?.close();
			entry.current = null;
		} else if (entry.current) entry.current.update(menu(place));
		else {
			const target = appendTo === 'body' ? document.body : appendTo instanceof HTMLElement ? appendTo : element.current!;
			entry.current = outlet().open(menu(place), target);
		}
	});
	useHubLayoutEffect(
		() => () => {
			entry.current?.close();
			entry.current = null;
		},
		[]
	);

	const tooltip = useHubTableTooltip<HTMLButtonElement>(useHubUnwrapAsync(options.tooltip ?? ''));
	const title = useHubUnwrapAsync(options.title ?? '');
	const color = resolveHubAccent(options.color ?? 'neutral');

	return (
		<HubHost as="hub-table-dropdown" {...rest} ref={element}>
			<div className={hubClassNames('hub-table-dropdown', shown && 'hub-table-dropdown--open')}>
				<button
					className={`hub-table-dropdown__toggle hub-table-dropdown__toggle--${options.fill ?? 'clear'}`}
					type="button"
					style={{ color: color ?? undefined } as CSSProperties}
					ref={tooltip.ref}
					aria-expanded={shown}
					onClick={(event) => {
						toggle();
						event.stopPropagation();
					}}
					disabled={disabled}
				>
					<div className="hub-table-dropdown__toggle-content">
						<i
							className={hubClassNames(
								'hub-table-dropdown__icon',
								options.icon || 'hub-table-dropdown__icon--ellipsis-v'
							)}
						/>
						{options.title && <span className="hub-table-dropdown__title">{title}</span>}
					</div>
				</button>
			</div>
		</HubHost>
	);
}

/**
 * A button that opens the actions of a row.
 *
 * @deprecated Register an actions adapter with `HubPaginableActionsProvider` and
 * `hubActionsAdapter` of `react-hub-ui-buttons`. This menu does not flip when it does not fit,
 * does not follow a scrolling container and only closes on a click outside.
 */
export const HubPaginableTableDropdown = forwardRef(TableDropdownInner) as <T = any>(
	props: HubPaginableTableDropdownProps<T> & { ref?: Ref<HubPaginableTableDropdownHandle<T>> }
) => ReturnType<typeof TableDropdownInner>;
