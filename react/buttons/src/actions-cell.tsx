import { Fragment, forwardRef, type HTMLAttributes, type MouseEvent } from 'react';
import { HubHost, hubClassNames, hubMergeRefs } from 'react-hub-ui-utils';
import { foldRowActions, toButtonVariant } from '../../../projects/buttons/src/lib/integrations/row-actions';
import type {
	HubActionsCellConfig,
	HubRowButtonAction,
	HubRowMenuAction
} from '../../../projects/buttons/src/lib/integrations/actions.types';
import { HubButton } from './button';
import { useHubElementEvents } from './dom';
import { useHubDropdown, type HubDropdown } from './dropdown';
import { HubDropdownDivider, HubDropdownItem, HubDropdownPanel } from './dropdown-panel';
import { MoreIcon } from './icons';

/* A host that draws the actions in a clickable row must not take a click on them for its own. */
const keep = (event: MouseEvent) => event.stopPropagation();

/**
 * The ref of an action. The click is stopped on the button itself, so no listener of the row
 * hears it, and what the button does runs there too, as React's own handlers no longer would.
 */
function useActionClick(run: () => void) {
	return useHubElementEvents<HTMLElement>({
		click: (event: Event) => {
			event.stopPropagation();
			run();
		}
	});
}

/** The ref of a button that opens a menu of actions. */
function useMenuTrigger(dropdown: HubDropdown) {
	return hubMergeRefs(
		dropdown.props.ref,
		useActionClick(() => dropdown.toggle())
	);
}

function FoldedActions({ config }: { config: HubActionsCellConfig }) {
	const label = config.moreLabel ?? 'More actions';
	const dropdown = useHubDropdown(
		<HubDropdownPanel onClick={keep}>
			{foldRowActions(config)!.map((group, index) => (
				<Fragment key={index}>
					{index > 0 && <HubDropdownDivider />}
					{group.map((item, position) => (
						<HubDropdownItem
							key={position}
							icon={item.icon}
							disabled={item.disabled}
							color={item.color === 'danger' ? 'danger' : 'default'}
							onItemClick={() => item.onSelect()}
						>
							{item.label ?? item.tooltip}
						</HubDropdownItem>
					))}
				</Fragment>
			))}
		</HubDropdownPanel>,
		{ placement: config.placement ?? 'bottom-end' }
	);
	const trigger = useMenuTrigger(dropdown);
	return (
		<>
			<HubButton
				as="button"
				type="button"
				variant="soft"
				color="neutral"
				className="hub-actions-cell__more"
				title={label}
				aria-label={label}
				ref={trigger}
			>
				<MoreIcon className="hub-actions-cell__more-icon" />
			</HubButton>
			{dropdown.panel}
		</>
	);
}

function MenuAction({ action }: { action: HubRowMenuAction }) {
	const dropdown = useHubDropdown(
		<HubDropdownPanel onClick={keep}>
			{action.items.map((item, index) => (
				<HubDropdownItem key={index} icon={item.icon} disabled={item.disabled} onItemClick={() => item.onSelect()}>
					{item.label}
				</HubDropdownItem>
			))}
		</HubDropdownPanel>,
		{ placement: action.placement ?? 'bottom-end' }
	);
	const trigger = useMenuTrigger(dropdown);
	return (
		<>
			<HubButton
				as="button"
				type="button"
				variant={toButtonVariant(action.variant)}
				color={action.color ?? 'neutral'}
				disabled={action.disabled}
				title={action.tooltip}
				aria-label={action.tooltip ?? action.label}
				ref={trigger}
			>
				<ActionContent icon={action.icon} label={action.label} />
			</HubButton>
			{dropdown.panel}
		</>
	);
}

function ButtonAction({ action }: { action: HubRowButtonAction }) {
	const run = () => {
		if (!action.disabled) action.onSelect();
	};
	const click = useActionClick(run);
	return (
		<HubButton
			as="button"
			type="button"
			variant={toButtonVariant(action.variant)}
			color={action.color ?? 'neutral'}
			disabled={action.disabled}
			title={action.tooltip}
			aria-label={action.tooltip ?? action.label}
			holdToConfirm={!!action.holdToConfirm}
			holdLabel={action.holdLabel ?? 'Hold to confirm'}
			onHoldConfirmed={run}
			ref={click}
		>
			<ActionContent icon={action.icon} label={action.label} />
		</HubButton>
	);
}

function ActionContent({ icon, label }: { icon?: string; label?: string }) {
	return (
		<>
			{icon && <i className={icon} aria-hidden="true" />}
			{label && <span>{label}</span>}
		</>
	);
}

export interface HubActionsCellProps extends HTMLAttributes<HTMLElement> {
	/** The actions of the row and how to draw them. */
	config: HubActionsCellConfig;
}

/**
 * The actions of one table row, drawn with the buttons and the dropdown of this package. It
 * knows nothing about tables: it takes the neutral description a host library hands over.
 */
export const HubActionsCell = forwardRef<HTMLElement, HubActionsCellProps>(function HubActionsCell(
	{ config, className, style, ...rest },
	ref
) {
	return (
		<HubHost
			as="hub-actions-cell"
			{...rest}
			ref={ref}
			className={hubClassNames('hub-actions-cell', className)}
			style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--hub-ref-space-2, 0.5rem)', ...style }}
		>
			{config.collapsed ? (
				<FoldedActions config={config} />
			) : (
				config.actions.map((action, index) =>
					action.kind === 'menu' ? (
						<MenuAction key={index} action={action} />
					) : (
						<ButtonAction key={index} action={action} />
					)
				)
			)}
		</HubHost>
	);
});
