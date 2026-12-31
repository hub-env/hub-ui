import { Fragment, useRef, useState } from 'react';
import { HubHost, hubTranslate, ucfirst, useHubTranslation } from 'react-hub-ui-utils';
import {
	appliedMenuFilter,
	emptyMenuFilter,
	matchesWithoutValue,
	menuFilterMatchModes
} from '../../../projects/paginable/src/lib/components/menu-filter/menu-filter.logic';
import {
	MenuFilterOperators,
	type MatchModes,
	type MenuFilterValue
} from '../../../projects/paginable/src/lib/interfaces/column-filter-event';

/** What the menu reads from the header of its column. */
export interface MenuFilterHeader {
	filter?: {
		/** Kind of value of the column. It decides the match modes and the field. */
		type?: string;
		placeholder?: string;
		trueLabel?: string;
		falseLabel?: string;
	};
}

/** Props of {@link MenuFilter}. */
export interface MenuFilterProps {
	/** The column the menu filters. */
	header?: MenuFilterHeader;
	/** The rules in force, or `null` for none. */
	value?: MenuFilterValue | null;
	/** Called on apply and on clear with the rules that say something, or `null`. */
	onValueChange?: (value: MenuFilterValue | null) => void;
	/** Closes the dropdown the menu is in. */
	onClose?: () => void;
	/** Class of the element of the menu. */
	className?: string;
}

interface Rule {
	key: number;
	value: unknown;
	/** What a number field shows while it is being typed. */
	text?: string;
	matchMode: MatchModes;
	disabled: boolean;
}

const PREFIX = 'HUBUI.PAGINABLE';

/** The rules of the menu filter of a column, as the items of the dropdown that holds them. */
export function MenuFilter({ header, value = null, onValueChange, onClose, className }: MenuFilterProps) {
	const type = header?.filter?.type;
	const matchModes = menuFilterMatchModes(type);
	const labels = useHubTranslation();
	const label = (key: string) => ucfirst(hubTranslate(labels, key, undefined, PREFIX));
	const nextKey = useRef(0);
	const rule = (given?: { value?: unknown; matchMode?: MatchModes }): Rule => ({
		key: nextKey.current++,
		value: given?.value ?? null,
		matchMode: given?.matchMode ?? matchModes[0],
		disabled: false
	});
	const load = (from: MenuFilterValue | null) => {
		const { operator, rules } = from ?? emptyMenuFilter(matchModes);
		return { operator, rules: rules.map(rule) };
	};

	const [form, setForm] = useState(() => load(value));
	const published = useRef(value);
	const [written, setWritten] = useState(value);
	/* What the menu has just published is already what it shows. */
	if (value !== written) {
		setWritten(value);
		if (value !== published.current) setForm(load(value));
	}

	const change = (key: number, changes: Partial<Rule>) =>
		setForm((current) => ({
			...current,
			rules: current.rules.map((each) => (each.key === key ? { ...each, ...changes } : each))
		}));

	const apply = (operator: MenuFilterValue['operator'], rules: Rule[]) => {
		const applied = appliedMenuFilter(
			operator,
			rules.map(({ value: typed, matchMode, disabled }) => ({ ...(!disabled && { value: typed }), matchMode }) as never)
		);
		published.current = applied;
		onValueChange?.(applied);
		onClose?.();
	};

	const field = (each: Rule) => {
		const shared = {
			className: 'hub-filter__control hub-filter__rule-value',
			disabled: each.disabled
		};
		if (type === 'boolean')
			return (
				<select
					className="hub-filter__control hub-filter__control--select hub-filter__rule-value"
					disabled={each.disabled}
					value={each.value == null ? '' : String(each.value)}
					onChange={({ target }) => change(each.key, { value: target.value === '' ? null : target.value === 'true' })}
				>
					<option value="">{header?.filter?.placeholder ?? label('SELECT_ONE')}</option>
					<option value="true">{header?.filter?.trueLabel ?? label('TRUE')}</option>
					<option value="false">{header?.filter?.falseLabel ?? label('FALSE')}</option>
				</select>
			);
		const number = type === 'number' || type === 'number-range';
		return (
			<div>
				<input
					{...shared}
					type={number ? 'number' : type === 'date' || type === 'date-range' ? 'date' : 'text'}
					value={(each.text ?? each.value ?? '') as string}
					onChange={({ target }) =>
						change(
							each.key,
							number
								? { text: target.value, value: target.value === '' ? null : parseFloat(target.value) }
								: { value: target.value }
						)
					}
				/>
			</div>
		);
	};

	const several = form.rules.length > 1;

	return (
		<HubHost as="hub-menu-filter" className={className}>
			{type !== 'boolean' && (
				<li className="hub-filter__item hub-filter__operator">
					<select
						className="hub-filter__control hub-filter__control--select hub-filter__operator-control"
						value={form.operator}
						onChange={({ target }) =>
							setForm((current) => ({ ...current, operator: target.value as MenuFilterOperators }))
						}
						onClick={(event) => event.stopPropagation()}
					>
						<option value="and">{label('MATCH_ALL')}</option>
						<option value="or">{label('MATCH_ANY')}</option>
					</select>
				</li>
			)}
			{form.rules.map((each, index) => (
				<Fragment key={each.key}>
					<li className="hub-filter__item hub-filter__rule">
						<div className="hub-filter__rule-body">
							<select
								className="hub-filter__control hub-filter__control--select hub-filter__rule-mode"
								value={each.matchMode}
								onChange={({ target }) => {
									const matchMode = target.value as MatchModes;
									change(each.key, { matchMode, disabled: matchesWithoutValue(matchMode) });
								}}
							>
								{matchModes.map((mode) => (
									<option key={mode} value={mode}>
										{label(`MATCH_MODES.${mode.toUpperCase()}`)}
									</option>
								))}
							</select>
							{!matchesWithoutValue(each.matchMode) && <div>{field(each)}</div>}
						</div>
						{several && (
							<div className="hub-filter__rule-actions">
								<button
									type="button"
									className="hub-filter__remove-rule"
									onClick={() =>
										setForm((current) => ({
											...current,
											rules: current.rules.filter((_, at) => at !== index)
										}))
									}
								>
									<i className="hub-filter__icon hub-filter__icon--trash" />
									{label('REMOVE_RULE')}
								</button>
							</div>
						)}
					</li>
					{several && (
						<li className="hub-filter__divider">
							<hr className="hub-filter__divider-line" />
						</li>
					)}
				</Fragment>
			))}
			{type !== 'boolean' && (
				<li className="hub-filter__item hub-filter__add-rule">
					<button
						type="button"
						className="hub-filter__add-rule-btn"
						onClick={(event) => {
							const added = rule();
							setForm((current) => ({ ...current, rules: [...current.rules, added] }));
							event.stopPropagation();
						}}
					>
						<i className="hub-filter__icon hub-filter__icon--plus" />
						{label('ADD_RULE')}
					</button>
				</li>
			)}
			<li className="hub-filter__item hub-filter__actions">
				<div className="hub-filter__actions-content">
					<button
						type="button"
						className="hub-filter__clear"
						onClick={() => {
							const rules = [rule()];
							setForm((current) => ({ ...current, rules }));
							apply(form.operator, rules);
						}}
					>
						{label('CLEAR')}
					</button>
					<button type="button" className="hub-filter__apply" onClick={() => apply(form.operator, form.rules)}>
						{label('APPLY')}
					</button>
				</div>
			</li>
		</HubHost>
	);
}
