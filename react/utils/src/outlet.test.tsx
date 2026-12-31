import { act, render } from '@testing-library/react';
import { createContext, forwardRef, StrictMode, useContext, useEffect, type ReactNode } from 'react';
import { HubOutletProvider, HubOutletScope, hubOutlet, PopupService, useHubOutletScope, useHubOverlay } from './index';

const Name = createContext('nobody');
const Greeting = () => <b>Hello, {useContext(Name)}</b>;
const place = () => document.body.appendChild(document.createElement('div'));

describe('HubOutlet', () => {
	it('paints outside the tree what still reads its contexts', () => {
		const container = place();
		const { unmount } = render(
			<Name.Provider value="Ana">
				<HubOutletProvider />
			</Name.Provider>
		);
		let entry!: ReturnType<ReturnType<typeof hubOutlet>['open']>;
		act(() => void (entry = hubOutlet().open(<Greeting />, container)));
		expect(container.textContent).toBe('Hello, Ana');

		act(() => entry.close());
		expect(container.textContent).toBe('');
		unmount();
	});

	it('works without a provider, in a tree of its own', () => {
		const container = place();
		act(() => void hubOutlet().open(<Greeting />, container));
		expect(container.textContent).toBe('Hello, nobody');
	});

	it('keeps the state of what stays when the content changes', () => {
		const container = place();
		const mounted = vi.fn();
		const Counted = ({ label }: { label: string }) => {
			useEffect(() => mounted(), []);
			return <i>{label}</i>;
		};
		render(<HubOutletProvider />);
		let entry!: ReturnType<ReturnType<typeof hubOutlet>['open']>;
		act(() => void (entry = hubOutlet().open(<Counted label="one" />, container)));
		act(() => entry.update(<Counted label="two" />));
		expect(container.textContent).toBe('two');
		expect(mounted).toHaveBeenCalledTimes(1);
	});

	it('leaves nothing behind in strict mode', () => {
		const { unmount } = render(
			<StrictMode>
				<HubOutletProvider />
			</StrictMode>
		);
		const inside = hubOutlet();
		unmount();
		expect(hubOutlet()).not.toBe(inside);
	});
});

describe('useHubOverlay', () => {
	it('opens an overlay whose content reads the contexts of the closest provider', () => {
		let overlay!: ReturnType<typeof useHubOverlay>;
		const Opener = () => {
			overlay = useHubOverlay();
			return null;
		};
		render(
			<Name.Provider value="Ana">
				<HubOutletProvider>
					<Name.Provider value="Eva">
						<Opener />
					</Name.Provider>
				</HubOutletProvider>
			</Name.Provider>
		);
		const ref = overlay.create();
		act(() => void ref.attach(<Greeting />));
		expect(ref.container?.textContent).toBe('Hello, Ana');
		act(() => ref.dispose());
		expect(document.querySelector('.hub-overlay-container')).toBeNull();
	});
});

describe('a package that carries its own copy of the outlet', () => {
	it('paints in the provider of the application, in its tree', async () => {
		vi.resetModules();
		const copy = await import('./outlet');
		expect(copy.hubOutlet).not.toBe(hubOutlet);

		let fromContext!: () => InstanceType<typeof copy.HubOutlet>;
		const Asks = () => ((fromContext = copy.useHubOutlet()), null);
		const { unmount } = render(
			<Name.Provider value="Ana">
				<HubOutletProvider>
					<Asks />
				</HubOutletProvider>
			</Name.Provider>
		);
		const container = place();
		expect(fromContext()).toBe(copy.hubOutlet());
		act(() => void copy.hubOutlet().open(<Greeting />, container));
		expect(container.textContent).toBe('Hello, Ana');
		unmount();
		expect(container.textContent).toBe('');
	});
});

describe('HubOutletScope', () => {
	it('paints in the tree of a component what an adapter draws for it', () => {
		let scope: ReturnType<typeof useHubOutletScope>;
		const Host = () => <i>{String((scope = useHubOutletScope()) !== undefined)}</i>;
		const container = place();
		const { unmount } = render(
			<Name.Provider value="Ana">
				<HubOutletProvider />
				<Name.Provider value="Luis">
					<HubOutletScope>
						<Host />
					</HubOutletScope>
				</Name.Provider>
			</Name.Provider>
		);
		act(() => void scope!.open(<Greeting />, container));
		expect(container.textContent).toBe('Hello, Luis');

		/* A dialog opened from inside must not go away with the component. */
		expect(hubOutlet()).not.toBe(scope);
		unmount();
		expect(container.textContent).toBe('');
	});
});

describe('PopupService', () => {
	const Window = forwardRef<HTMLElement, { title?: string; children?: ReactNode }>(({ title, children }, ref) => (
		<section ref={ref} title={title}>
			{children}
		</section>
	));

	it('shows one window at a time, changes its props and takes it away', () => {
		const popup = new PopupService(Window);
		let opened!: ReturnType<typeof popup.open>;
		act(
			() =>
				void (opened = popup.open((name: string) => <Name.Provider value={name}>{<Greeting />}</Name.Provider>, 'Ana'))
		);
		const element = opened.windowRef.element!;
		expect(element.classList.contains('show')).toBe(true);
		expect(element.textContent).toBe('Hello, Ana');

		act(() => opened.windowRef.setProps({ title: 'A greeting' }));
		expect(element.title).toBe('A greeting');
		act(() => void popup.open('ignored'));
		expect(document.querySelectorAll('section')).toHaveLength(1);

		const closed = vi.fn();
		act(() => void popup.close().subscribe(closed));
		expect(closed).toHaveBeenCalledTimes(1);
		expect(document.querySelector('section')).toBeNull();
	});
});
