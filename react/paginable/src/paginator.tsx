import { forwardRef, useContext, useRef, type HTMLAttributes, type Ref } from 'react';
import { HubHost, ucfirst, useHubControlled, useHubHandle, useHubTranslation, hubTranslate } from 'react-hub-ui-utils';
import {
	paginatorControls,
	paginatorLabelKey,
	type PaginatorControl,
	type PaginatorPlacement
} from '../../../projects/paginable/src/lib/components/paginator/paginator-logic';
import { HUB_TABLE_LOCK } from './table-lock';

/** Props of {@link HubPaginator}. */
export interface HubPaginatorProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Mirrors what each arrow does, for right to left layouts. @default false */
	rtl?: boolean;
	/** Page shown, when the application keeps it. */
	page?: number;
	/** Page shown at first, when the paginator keeps it. @default 1 */
	defaultPage?: number;
	/** Called with the page the person asks for. */
	onPageChange?: (page: number) => void;
	/** Total of pages. Without it there is no arrow to the last one. */
	numberOfPages?: number | null;
	/** Which end of its collection this paginator sits at, when there is more than one. @default null */
	placement?: PaginatorPlacement | null;
}

/** What the `ref` of a paginator gives. */
export interface HubPaginatorHandle {
	element: HTMLElement | null;
	goToFirst(): void;
	goToPrevious(): void;
	goToNext(): void;
	goToLast(): void;
}

const PREFIX = 'HUBUI.PAGINABLE';

/** Page links with arrows to the first, previous, next and last page. */
export const HubPaginator = forwardRef(function HubPaginator(
	{ rtl = false, page: given, defaultPage = 1, onPageChange, numberOfPages, placement = null, ...rest }: HubPaginatorProps,
	ref: Ref<HubPaginatorHandle>
) {
	const [page, setPage] = useHubControlled(given, defaultPage, onPageChange);
	const element = useRef<HTMLElement>(null);
	const locked = useContext(HUB_TABLE_LOCK);
	const labels = useHubTranslation();
	const label = (key: string) => ucfirst(hubTranslate(labels, key, undefined, PREFIX));
	const { first, previous, next, last } = paginatorControls(page, numberOfPages, rtl);
	const go = ({ disabled, target }: PaginatorControl) => !disabled && setPage(target);

	useHubHandle(ref, {
		get element() {
			return element.current;
		},
		goToFirst: () => go(first),
		goToPrevious: () => go(previous),
		goToNext: () => go(next),
		goToLast: () => go(last)
	});

	const arrow = (name: string, control: PaginatorControl, icon: string, wrapped: boolean, open = false) => {
		const off = !open && control.disabled;
		const glyph = <i className={`hub-paginator__icon hub-paginator__icon--${icon}`} />;
		return (
			<li className={off ? 'hub-paginator__item hub-paginator__item--disabled' : 'hub-paginator__item'}>
				<button
					type="button"
					className="hub-paginator__link"
					disabled={locked}
					aria-label={label(name)}
					aria-disabled={off ? 'true' : undefined}
					tabIndex={off ? -1 : undefined}
					onClick={() => (open ? setPage(control.target) : go(control))}
				>
					{wrapped ? (
						<span className="hub-paginator__icon-wrapper" aria-hidden="true">
							{glyph}
						</span>
					) : (
						glyph
					)}
				</button>
			</li>
		);
	};
	const number = (value: number) => (
		<li className="hub-paginator__item">
			<button type="button" className="hub-paginator__link" disabled={locked} onClick={() => setPage(value)}>
				{value}
			</button>
		</li>
	);
	const gap = (
		<li className="hub-paginator__item hub-paginator__item--disabled">
			<span className="hub-paginator__link" aria-hidden="true">
				...
			</span>
		</li>
	);

	return (
		<HubHost as="hub-paginator" {...rest} ref={element}>
			<nav className="hub-paginator-container" aria-label={label(paginatorLabelKey(placement))}>
				<ul className="hub-paginator">
					{arrow('FIRST', first, 'angle-double-left', false)}
					{arrow('PREVIOUS', previous, 'angle-left', true)}
					{page - 1 > 1 && gap}
					{page - 1 >= 1 && number(page - 1)}
					<li className="hub-paginator__item hub-paginator__item--active">
						<button type="button" className="hub-paginator__link" aria-current="page" disabled={locked}>
							{page}
						</button>
					</li>
					{numberOfPages ? (
						<>
							{page + 1 <= numberOfPages && number(page + 1)}
							{page + 1 < numberOfPages && gap}
							{arrow('NEXT', next, 'angle-right', true)}
							{arrow('LAST', last, 'angle-double-right', false)}
						</>
					) : (
						arrow('NEXT', next, 'angle-right', true, true)
					)}
				</ul>
			</nav>
		</HubHost>
	);
});
