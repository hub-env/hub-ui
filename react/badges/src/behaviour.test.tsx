import { act, createRef, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { HubBadge, HubBadgeTooltipProvider, HubChip, HubChipSet, type HubChipHandle } from './index';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

let host: HTMLElement;
let root: Root;
const render = (node: React.ReactNode) => act(async () => root.render(node));
const actions = () => [...host.querySelectorAll<HTMLElement>('.hub-chip__action')];
const pressed = () => actions().map((button) => button.getAttribute('aria-pressed'));
const click = (index: number) => act(async () => actions()[index].click());

beforeEach(() => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
});
afterEach(async () => {
	await act(async () => root.unmount());
	host.remove();
});

describe('chips in React', () => {
	it('renders the selection of the set on the server', () => {
		const html = renderToString(
			<HubChipSet defaultValue="b">
				<HubChip value="a">A</HubChip>
				<HubChip value="b" removable>
					B
				</HubChip>
			</HubChipSet>
		);
		expect(html.match(/aria-pressed="(true|false)"/g)).toEqual(['aria-pressed="false"', 'aria-pressed="true"']);
	});

	it('keeps a controlled set on its value when the owner does not accept a toggle', async () => {
		const onValueChange = vi.fn();
		await render(
			<HubChipSet value="a" onValueChange={onValueChange}>
				<HubChip value="a">A</HubChip>
				<HubChip value="b">B</HubChip>
			</HubChipSet>
		);
		await click(1);
		expect(onValueChange).toHaveBeenCalledWith('b');
		expect(pressed()).toEqual(['true', 'false']);
	});

	it('tells the siblings it deselects, and can end with nothing selected', async () => {
		const onFirst = vi.fn();
		const onValueChange = vi.fn();
		await render(
			<HubChipSet defaultValue="a" onValueChange={onValueChange}>
				<HubChip value="a" onSelectedChange={onFirst}>
					A
				</HubChip>
				<HubChip value="b">B</HubChip>
			</HubChipSet>
		);
		await click(1);
		expect(onFirst.mock.calls).toEqual([[true], [false]]);
		await click(1);
		expect(onValueChange).toHaveBeenLastCalledWith(undefined);
		expect(pressed()).toEqual(['false', 'false']);
	});

	it('tells once, at the start, each chip the set finds in another state', async () => {
		const calls: [string, boolean][] = [];
		const chip = (value: string, defaultSelected = false) => (
			<HubChip
				value={value}
				defaultSelected={defaultSelected}
				onSelectedChange={(selected) => calls.push([value, selected])}
			>
				{value}
			</HubChip>
		);
		await render(
			<StrictMode>
				<HubChipSet defaultValue="a">
					{chip('a')}
					{chip('b', true)}
					{chip('c')}
				</HubChipSet>
			</StrictMode>
		);
		expect(calls).toEqual([
			['a', true],
			['b', false]
		]);
		expect(pressed()).toEqual(['true', 'false', 'false']);
	});

	it('changes its state through the ref', async () => {
		const ref = createRef<HubChipHandle>();
		const onSelectedChange = vi.fn();
		await render(
			<HubChip ref={ref} onSelectedChange={onSelectedChange}>
				A
			</HubChip>
		);
		await act(async () => ref.current!.setSelected(true));
		expect(ref.current!.element.localName).toBe('hub-chip');
		expect(pressed()).toEqual(['true']);
		expect(onSelectedChange).toHaveBeenCalledExactlyOnceWith(true);
	});
});

describe('the tooltip of a badge', () => {
	it('uses the native title, and the adapter of the provider instead of it', async () => {
		await render(<HubBadge tooltip="Full text">Tag</HubBadge>);
		expect(host.querySelector('hub-badge')!.getAttribute('title')).toBe('Full text');

		const handle = { update: vi.fn(), destroy: vi.fn() };
		const adapter = { attach: vi.fn(() => handle) };
		const badge = (tooltip: string) => (
			<HubBadgeTooltipProvider adapter={adapter}>
				<HubBadge tooltip={tooltip}>Tag</HubBadge>
			</HubBadgeTooltipProvider>
		);
		await render(badge('One'));
		await render(badge('Two'));
		expect(host.querySelector('hub-badge')!.hasAttribute('title')).toBe(false);
		expect(adapter.attach).toHaveBeenCalledWith(host.querySelector('hub-badge'), 'One');
		expect(handle.update).toHaveBeenCalledWith('Two');
		await render(badge(''));
		expect(handle.destroy).toHaveBeenCalled();
	});
});
