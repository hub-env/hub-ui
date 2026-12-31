import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { HubOutletProvider } from '../../utils/src/outlet';
import {
	HUB_ACTION_SHEET_CONFIG,
	HUB_ACTION_SHEET_DEFAULTS,
	HubActionSheetProvider,
	createHubActionSheet,
	useHubActionSheet,
	type HubActionSheet,
	type HubActionSheetOptions,
	type HubActionSheetRef
} from './index';

const host = () => document.querySelector<HTMLElement>('hub-action-sheet');
const sheet = () => host()?.querySelector<HTMLElement>('.hub-action-sheet__sheet') as HTMLElement;
const button = (name: string) => screen.getByRole('button', { name });

const open = async (options: HubActionSheetOptions<string>, service = createHubActionSheet({ animation: false })) => {
	let ref!: HubActionSheetRef<string>;
	await act(async () => void (ref = service.open(options)));
	return ref;
};

afterEach(async () => {
	for (let leftover = host(); leftover; leftover = host()) leftover.remove();
});

describe('the action sheet in React', () => {
	it('puts the sheet on the body, takes what a call leaves undefined from the defaults and answers once', async () => {
		const ref = await open({ buttons: [{ text: 'Save', data: 'x' }], animation: undefined });
		const heard = vi.fn();
		ref.closed.subscribe(heard);
		expect(host()?.parentElement).toBe(document.body);
		expect(host()?.classList.contains('hub-action-sheet--animated')).toBe(false);
		expect(ref.settled).toBe(false);
		await act(async () => ref.dismiss('later'));
		await act(async () => ref.dismiss('again'));
		expect(ref.settled).toBe(true);
		expect(await ref.result).toEqual({ role: 'later' });
		expect(heard.mock.calls).toEqual([[{ role: 'later' }]]);
		expect(host()).toBeNull();
	});

	it('animates unless told not to', async () => {
		const ref = await open({ buttons: [{ text: 'Ok' }] }, createHubActionSheet());
		expect(host()?.classList.contains('hub-action-sheet--animated')).toBe(true);
		await act(async () => ref.dismiss());
		expect(host()).toBeNull();
	});

	it('writes the sub-header, the icon, the classes and the roles of its actions', async () => {
		const ref = await open({
			header: 'File',
			subHeader: 'One page',
			panelClass: 'mine other',
			variant: 'brand',
			buttons: [
				{ text: 'Keep', icon: 'fa fa-star', cssClass: ['a', 'b'], role: 'archive' },
				{ text: 'Now', role: 'selected', disabled: true },
				{ text: 'Cancel', role: 'cancel' }
			]
		});
		expect(sheet().querySelector('.hub-action-sheet__sub-header')?.textContent).toBe('One page');
		expect(sheet().classList.contains('mine') && sheet().classList.contains('other')).toBe(true);
		expect(host()?.getAttribute('data-variant')).toBe('brand');
		expect(host()?.style.getPropertyValue('--hub-action-sheet-accent')).toBe('var(--hub-sys-color-brand)');
		expect(button('Keep').querySelector('i')?.getAttribute('aria-hidden')).toBe('true');
		expect(button('Keep').classList.contains('a') && button('Keep').classList.contains('b')).toBe(true);
		expect(button('Now').getAttribute('aria-current')).toBe('true');
		expect((button('Now') as HTMLButtonElement).disabled).toBe(true);
		expect(button('Cancel').closest('.hub-action-sheet__cancel')).not.toBeNull();
		await act(async () => void fireEvent.click(button('Keep')));
		expect(await ref.result).toEqual({ role: 'archive' });
	});

	it.each(['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'neutral', 'light', 'dark'])(
		'leaves the accent of %s to the stylesheet',
		async (variant) => {
			const ref = await open({ variant, buttons: [{ text: 'Ok' }] });
			expect(host()?.getAttribute('data-variant')).toBe(variant);
			expect(host()?.style.getPropertyValue('--hub-action-sheet-accent')).toBe('');
			await act(async () => ref.dismiss());
		}
	);

	it('traps Tab and ignores Escape with a modifier', async () => {
		const ref = await open({ buttons: [{ text: 'First' }, { text: 'Off', disabled: true }, { text: 'Last' }] });
		expect(document.activeElement).toBe(button('First'));
		fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true });
		expect(document.activeElement).toBe(button('Last'));
		fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
		expect(document.activeElement).toBe(button('First'));
		fireEvent.keyDown(document, { key: 'Escape', shiftKey: true });
		fireEvent.keyDown(document, { key: 'Escape', ctrlKey: true });
		expect(ref.settled).toBe(false);
		await act(async () => void fireEvent.keyDown(document, { key: 'Escape' }));
		expect(await ref.result).toEqual({ role: 'escape' });
	});

	it('takes a quarter of its height as the distance of a swipe and captures the pointer', async () => {
		const ref = await open({ buttons: [{ text: 'Ok' }] });
		const grip = sheet().querySelector<HTMLElement>('.hub-action-sheet__grip') as HTMLElement;
		const captured = vi.fn();
		grip.setPointerCapture = captured;
		Object.defineProperty(sheet(), 'offsetHeight', { value: 400 });
		const drag = async (distance: number) => {
			/* jsdom has no PointerEvent, so the pointer fields are written on a mouse event. */
			for (const [type, clientY] of [
				['pointerdown', 0],
				['pointermove', distance],
				['pointerup', distance]
			] as const) {
				const event = new MouseEvent(type, { bubbles: true, button: 0, clientY });
				Object.defineProperty(event, 'pointerId', { value: 1 });
				await act(async () => void grip.dispatchEvent(event));
			}
		};
		await drag(99);
		expect(ref.settled).toBe(false);
		expect(sheet().style.transform).toBe('');
		expect(captured).toHaveBeenCalledWith(1);
		await drag(100);
		expect(await ref.result).toEqual({ role: 'swipe' });
	});

	it('opens once from a component under StrictMode, in the tree of the outlet, and reads its provider', async () => {
		let service!: HubActionSheet;
		function Opener() {
			service = useHubActionSheet();
			return <button type="button">Open</button>;
		}
		const view = render(
			<StrictMode>
				<HubOutletProvider>
					<HubActionSheetProvider animation={false} swipeToClose={false} variant="brand" panelClass="app">
						<Opener />
					</HubActionSheetProvider>
				</HubOutletProvider>
			</StrictMode>
		);
		const opener = screen.getByRole('button', { name: 'Open' });
		opener.focus();
		const ref = await open({ buttons: [{ text: 'Ok' }] }, service);
		expect(document.querySelectorAll('hub-action-sheet')).toHaveLength(1);
		expect(sheet().classList.contains('app')).toBe(true);
		expect(sheet().querySelector('.hub-action-sheet__grip')).toBeNull();
		expect(host()?.getAttribute('data-variant')).toBe('brand');
		expect(document.activeElement).toBe(button('Ok'));
		await act(async () => void fireEvent.click(button('Ok')));
		expect(ref.settled).toBe(true);
		expect(document.activeElement).toBe(opener);
		view.unmount();
	});

	it('reads a whole configuration given to the context', async () => {
		let service!: HubActionSheet;
		function Opener() {
			service = useHubActionSheet();
			return null;
		}
		render(
			<HUB_ACTION_SHEET_CONFIG.Provider value={{ ...HUB_ACTION_SHEET_DEFAULTS, animation: false, keyboard: false }}>
				<Opener />
			</HUB_ACTION_SHEET_CONFIG.Provider>
		);
		const ref = await open({ buttons: [{ text: 'Ok' }] }, service);
		fireEvent.keyDown(document, { key: 'Escape' });
		expect(ref.settled).toBe(false);
		await act(async () => ref.dismiss());
		expect(HUB_ACTION_SHEET_DEFAULTS).toEqual({
			backdropDismiss: true,
			keyboard: true,
			swipeToClose: true,
			animation: true
		});
	});
});
