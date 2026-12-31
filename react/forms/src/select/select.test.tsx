import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { OverlayRef } from 'react-hub-ui-utils';
import { HubOption, HubSelect, HubSelectConfigProvider, type HubSelectHandle, type HubSelectProps } from '../index';
import type { SelectBehaviour } from './behaviour';
import { SelectEngine } from './engine';
import { SelectPanel, type PanelBehaviour, type SelectPanelProps } from './panel';

const CITIES = [
	{ id: 1, name: 'New York' },
	{ id: 2, name: 'London' },
	{ id: 3, name: 'Beijing' }
];

const later = () => act(() => new Promise<void>((done) => setTimeout(done)));
const all = (selector: string, root: ParentNode = document) => [...root.querySelectorAll<HTMLElement>(selector)];
const options = () => all('.hub-select__panel-option');
const texts = () => options().map((one) => one.textContent);
const box = (root: ParentNode = document) => root.querySelector<HTMLElement>('.hub-select__box')!;
const search = () => document.querySelector<HTMLInputElement>('.hub-select__search input')!;

async function open(root?: ParentNode) {
	fireEvent.mouseDown(box(root));
	await later();
}

/** What the form sends. The browser tells about it in an event that jsdom does not have. */
function entriesOf(root: ParentNode): Array<[string, FormDataEntryValue]> {
	const form = root.querySelector('form')!;
	const formData = new FormData(form);
	form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
	return [...formData];
}
const sent = (fields: ReactNode) => entriesOf(render(<form>{fields}</form>).container);

/** Paints its content in the shadow of an element of its own. */
function Shadow({ children }: { children: ReactNode }) {
	const [root, setRoot] = useState<ShadowRoot | null>(null);
	return (
		<div id="shadow" ref={(element) => void (element && !root && setRoot(element.attachShadow({ mode: 'open' })))}>
			{root && createPortal(children, root)}
		</div>
	);
}

describe('hub-select keeps its write-value diagnostics out of production consoles', () => {
	const objectModel = <HubSelect items={CITIES} bindLabel="name" bindValue="id" value={{ id: 1 }} label="City" />;
	const oneForSeveral = <HubSelect items={['Spain', 'France']} multiple value="Spain" label="Countries" />;
	let warn: ReturnType<typeof vi.spyOn>;

	beforeEach(() => void (warn = vi.spyOn(console, 'warn').mockImplementation(() => {})));
	afterEach(() => {
		warn.mockRestore();
		vi.unstubAllEnvs();
	});

	describe('in a production build', () => {
		beforeEach(() => void vi.stubEnv('NODE_ENV', 'production'));

		it('says nothing when an object model is bound with bindValue and no compareWith', () => {
			render(objectModel);
			expect(warn).not.toHaveBeenCalled();
		});

		it('says nothing when a multiple select is handed a value that is not an array', () => {
			render(oneForSeveral);
			expect(warn).not.toHaveBeenCalled();
		});
	});

	describe('in development', () => {
		it('names the library when it reports the object model', () => {
			render(objectModel);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(warn.mock.calls[0][0]).toContain('[react-hub-ui-forms]');
			expect(warn.mock.calls[0][0]).toContain('`compareWith`');
		});

		it('names the library when it reports the non-array model', () => {
			render(oneForSeveral);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(warn.mock.calls[0][0]).toContain('[react-hub-ui-forms]');
			expect(warn.mock.calls[0][0]).toContain('should be an array');
		});
	});
});

describe('HubSelectEngineComponent', () => {
	describe('Auto-focus', () => {
		it('should focus dropdown', () => {
			render(<SelectEngine items={CITIES} bindLabel="name" autoFocus />);
			expect(document.activeElement).toBe(search());
		});
	});

	describe('Input guards and fallbacks', () => {
		it('should throw when compareWith input is not a function', () => {
			const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
			const wrong = 'not a function' as unknown as () => boolean;
			expect(() => render(<SelectEngine compareWith={wrong} />)).toThrow('`compareWith` must be a function.');
			quiet.mockRestore();
		});

		it('should warn when writing an object model with bindValue and no compareWith', () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const ref = createRef<SelectBehaviour>();
			render(<SelectEngine ref={ref} items={CITIES} bindValue="id" bindLabel="name" />);
			act(() => ref.current!.writeValue({ id: 1, name: 'New York' }));
			expect(warn).toHaveBeenCalledWith(expect.stringContaining('as your model with bindValue is not allowed'));
			warn.mockRestore();
		});
	});

	describe('Model bindings and data changes', () => {
		it('should reset marked item when [items] are changed and dropdown is opened', async () => {
			const ref = createRef<SelectBehaviour>();
			const tree = (items: any[], value: any) => <SelectEngine {...{ ref, items, value }} bindLabel="name" />;
			const { rerender } = render(tree(CITIES, CITIES[2]));
			await open();
			expect(ref.current!.itemsList.markedItem!.value).toBe(CITIES[2]);

			const value = { id: 5, name: 'New city' };
			rerender(tree(CITIES, value));
			rerender(tree([...CITIES, { id: 4, name: 'Paris' }], value));
			expect(ref.current!.itemsList.markedItem!.value).toBe(CITIES[0]);
		});
	});

	describe('Outside click', () => {
		it('should stay open when an option is clicked from within a shadow root (#2726)', async () => {
			const ref = createRef<SelectBehaviour>();
			render(
				<Shadow>
					<div className="list" />
					<SelectEngine ref={ref} items={CITIES} bindLabel="name" appendTo=".list" multiple closeOnSelect={false} />
				</Shadow>
			);
			const inside = document.getElementById('shadow')!.shadowRoot!;
			await open(inside);
			const option = inside.querySelector<HTMLElement>('.list .hub-select__panel-option')!;
			act(() => {
				option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
				option.click();
			});
			await later();

			expect(ref.current!.isOpen()).toBe(true);
			expect(ref.current!.selectedItems).toHaveLength(1);
		});
	});
});

describe('HubSelectPanelComponent', () => {
	const items = CITIES.map(({ name }, index) => ({ index, htmlId: `one-${index}`, label: name, value: name }));
	const sides: string[] = [];

	/** The panel says its side, and the select puts it on. This one writes it on whatever it is given. */
	function Around(props: Partial<SelectPanelProps> & { panel: React.Ref<PanelBehaviour> }) {
		const { panel, ...rest } = props;
		return <SelectPanel ref={panel} items={items} onSideChange={(side) => sides.push(side)} {...rest} />;
	}
	const sideOf = (element: Element) => /hub-select__panel--(\w+)/.exec(element.className)?.[1];

	beforeEach(() => void (sides.length = 0));

	describe('standalone usage without an overlay', () => {
		it('should fall back to the parent element as select host and position to bottom for auto', async () => {
			const panel = createRef<PanelBehaviour>();
			const outside = vi.fn();
			render(
				<div id="select">
					<Around panel={panel} onOutsideClick={outside} />
				</div>
			);
			await later();
			expect(panel.current!.currentPosition).toBe('bottom');
			expect(sideOf(panel.current!.element!)).toBe('bottom');
			expect(sides).toEqual(['bottom']);
			expect(panel.current!.element!.style.opacity).toBe('1');

			fireEvent.click(document.getElementById('select')!);
			expect(outside).not.toHaveBeenCalled();
		});

		it('should reflect the configured side directly when position is not auto', async () => {
			const panel = createRef<PanelBehaviour>();
			render(<Around panel={panel} position="top" />);
			await later();
			expect(panel.current!.currentPosition).toBe('top');
			expect(sideOf(panel.current!.element!)).toBe('top');
			expect(sides).toEqual(['top']);
		});

		it('should use the provided select element instead of the parent element', async () => {
			const external = document.body.appendChild(document.createElement('div'));
			const panel = createRef<PanelBehaviour>();
			const outside = vi.fn();
			const { container } = render(<Around panel={panel} selectElement={external} onOutsideClick={outside} />);
			await later();
			const press = (on: Element) => {
				fireEvent.mouseDown(on);
				fireEvent.click(on);
			};
			press(external);
			expect(outside).not.toHaveBeenCalled();
			press(container);
			expect(outside).toHaveBeenCalledTimes(1);
			external.remove();
		});
	});

	describe('overlay position changes', () => {
		it('should map an above pair to top', async () => {
			let tell: (pair: object) => void = () => undefined;
			const overlayRef = {
				updatePosition: () => undefined,
				getConfig: () => ({ positionStrategy: { onPositionChange: (listener: typeof tell) => (tell = listener) } })
			} as unknown as OverlayRef;
			const panel = createRef<PanelBehaviour>();
			render(<Around panel={panel} overlayRef={overlayRef} />);
			await later();
			act(() => tell({ originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' }));
			expect(panel.current!.currentPosition).toBe('top');
			expect(sideOf(panel.current!.element!)).toBe('top');
			expect(sides).toEqual(['top']);
		});
	});
});

describe('HubSelect', () => {
	it('works on its own and tells the value and the items picked', async () => {
		const onValueChange = vi.fn();
		const onChange = vi.fn();
		render(<HubSelect items={CITIES} bindLabel="name" bindValue="id" {...{ onValueChange, onChange }} />);
		await open();
		fireEvent.click(options()[1]);
		await later();

		expect(onValueChange.mock.calls).toEqual([[2]]);
		expect(onChange.mock.calls).toEqual([[CITIES[1]]]);
		expect(document.querySelector('.hub-select__value-label')!.textContent).toBe('London');
		expect(document.querySelector('hub-select-panel')).toBeNull();
	});

	it('goes back to the value it is given when nobody takes the new one', async () => {
		render(<HubSelect items={CITIES} bindLabel="name" bindValue="id" value={1} />);
		await open();
		fireEvent.click(options()[1]);
		await later();

		expect(document.querySelector('.hub-select__value-label')!.textContent).toBe('New York');
	});

	it('travels in the form under its name, once for each value', () => {
		const props = { items: CITIES, bindLabel: 'name', bindValue: 'id' };
		expect(sent(<HubSelect name="city" defaultValue={2} {...props} />)).toEqual([['city', '2']]);
		expect(sent(<HubSelect name="cities" multiple defaultValue={[1, 3]} {...props} />)).toEqual([
			['cities', '1'],
			['cities', '3']
		]);
		expect(sent(<HubSelect name="off" disabled defaultValue={2} {...props} />)).toEqual([]);
	});

	it.each(['radio', 'checkbox', 'buttons'] as const)('sends one entry with the %s format', (format) => {
		const { container } = render(
			<form>
				<HubSelect name="city" format={format} items={CITIES} bindLabel="name" bindValue="id" />
			</form>
		);
		fireEvent.click(all('input[type], button', container)[0]);
		expect(entriesOf(container)).toEqual([['city', '1']]);
	});

	it('takes the options written inside it, whoever writes them', async () => {
		const Sizes = ({ last }: { last: string }) => (
			<>
				<HubOption value="s">Small</HubOption>
				<HubOption value="l" disabled>
					{last}
				</HubOption>
			</>
		);
		const tree = (last: string) => (
			<HubSelect defaultValue="s">
				<Sizes last={last} />
			</HubSelect>
		);
		const { rerender } = render(tree('Large'));
		await open();
		expect(texts()).toEqual(['Small', 'Large']);
		expect(options()[1].classList).toContain('hub-select__panel-option--disabled');
		expect(document.querySelector('.hub-select__value-label')!.textContent).toBe('Small');

		rerender(tree('Extra large'));
		await later();
		expect(texts()).toEqual(['Small', 'Extra large']);
	});

	it('keeps the option that is marked when the same items come in another list', async () => {
		const tree = () => <HubSelect items={CITIES.map((one) => one)} bindLabel="name" />;
		const { rerender } = render(tree());
		await open();
		fireEvent.keyDown(search(), { key: 'ArrowDown' });
		fireEvent.keyDown(search(), { key: 'ArrowDown' });
		const marked = () => options().findIndex((one) => one.classList.contains('hub-select__panel-option--marked'));
		expect(marked()).toBe(2);
		rerender(tree());
		await later();
		expect(marked()).toBe(2);
	});

	it.each([
		['a function', (told: (term: string) => void) => told],
		['a subject', (told: (term: string) => void) => ({ next: told })]
	])('leaves the search to %s', async (_, typeahead) => {
		const told = vi.fn();
		render(<HubSelect items={CITIES} bindLabel="name" typeahead={typeahead(told)} />);
		await open();
		fireEvent.input(search(), { target: { value: 'lon' } });
		await later();
		expect(told).toHaveBeenCalledWith('lon');
		expect(texts()).toHaveLength(3);
	});

	it('keeps to itself what is typed to search', async () => {
		const onChange = vi.fn();
		render(
			<form onChange={onChange}>
				<HubSelect items={CITIES} bindLabel="name" />
			</form>
		);
		await open();
		fireEvent.input(search(), { target: { value: 'lon' } });
		await later();
		expect(texts()).toEqual(['London']);
		expect(onChange).not.toHaveBeenCalled();
	});

	it('paints the list next to the control when it is told to', async () => {
		const { container } = render(
			<>
				<div id="here" />
				<HubSelect items={CITIES} bindLabel="name" appendTo="#here" />
			</>
		);
		await open();
		expect(container.querySelector('#here hub-select-panel')).not.toBeNull();
	});

	it('is moved from its ref', async () => {
		const ref = createRef<HubSelectHandle>();
		const onValueChange = vi.fn();
		render(<HubSelect ref={ref} items={CITIES} bindLabel="name" bindValue="id" onValueChange={onValueChange} />);
		act(() => ref.current!.open());
		await later();
		expect(options()).toHaveLength(3);
		act(() => ref.current!.search('lon'));
		await later();
		expect(texts()).toEqual(['London']);
		act(() => ref.current!.close());
		await later();
		expect(options()).toHaveLength(0);
		act(() => ref.current!.setValue(3));
		expect(onValueChange).toHaveBeenLastCalledWith(3);
		act(() => ref.current!.focus());
		expect(document.activeElement).toBe(search());
	});

	it('shares its texts through the provider, and the closest one counts', async () => {
		render(
			<HubSelectConfigProvider notFoundText="Nada" placeholder="Elige">
				<HubSelectConfigProvider placeholder="Busca">
					<HubSelect items={[]} />
				</HubSelectConfigProvider>
			</HubSelectConfigProvider>
		);
		expect(document.querySelector('.hub-select__placeholder')!.textContent).toBe('Busca');
		await open();
		expect(texts()).toEqual(['Nada']);
	});

	it('opens, closes and leaves the page clean in strict mode', async () => {
		const props: HubSelectProps = { items: CITIES, bindLabel: 'name' };
		const { unmount } = render(
			<StrictMode>
				<HubSelect {...props} />
			</StrictMode>
		);
		await open();
		expect(all('hub-select-panel')).toHaveLength(1);
		unmount();
		expect(all('hub-select-panel, .hub-overlay-container')).toHaveLength(0);
	});
});

describe('hub-select open on arrival', () => {
	it('marks the first option it can choose, whatever the value is', async () => {
		const items = [{ name: 'off', disabled: true }, { name: 'one' }, { name: 'two' }];
		render(<HubSelect items={items} bindLabel="name" bindValue="name" value="two" autoOpen />);
		await later();
		expect(options().map((one) => one.className.includes('--marked'))).toEqual([false, true, false]);
	});
});

describe('hub-select with an item added after the list closed', () => {
	/* The item lands twice in the list, a fault Angular has too: both say the place of the first. */
	it('gives both the same place, as Angular does', async () => {
		let added!: (item: { name: string }) => void;
		const addTag = () => new Promise<{ name: string }>((resolve) => (added = resolve));
		render(<HubSelect items={[{ name: 'urgent' }]} bindLabel="name" multiple addTag={addTag} />);
		await open();
		fireEvent.input(search(), { target: { value: 'aa' } });
		await later();
		fireEvent.keyDown(search(), { key: 'Enter' });
		fireEvent.keyDown(search(), { key: 'Escape' });
		await act(async () => added({ name: 'aa' }));
		await open();
		expect(options().map((one) => one.getAttribute('aria-posinset'))).toEqual(['1', '2', '2']);
	});
});

describe('hub-select under StrictMode and after it leaves', () => {
	const cities = <HubSelect items={CITIES} bindLabel="name" autoOpen />;

	it('opens on arrival in StrictMode, with one list', async () => {
		render(<StrictMode>{cities}</StrictMode>);
		await later();
		expect(all('hub-select-panel')).toHaveLength(1);
		expect(texts()).toEqual(['New York', 'London', 'Beijing']);
	});

	it('asks once for the term it arrives with', async () => {
		const typeahead = vi.fn();
		render(
			<StrictMode>
				<HubSelect items={[]} autoOpen initialSearchTerm="lon" typeahead={typeahead} />
			</StrictMode>
		);
		await later();
		expect(typeahead.mock.calls).toEqual([['lon']]);
	});

	it('tells nobody of an added item that arrives when the field is gone', async () => {
		let added!: (item: { name: string }) => void;
		const addTag = () => new Promise<{ name: string }>((resolve) => (added = resolve));
		const onValueChange = vi.fn();
		const onAdd = vi.fn();
		const view = render(
			<HubSelect items={CITIES} bindLabel="name" multiple addTag={addTag} onValueChange={onValueChange} onAdd={onAdd} />
		);
		await open();
		fireEvent.input(search(), { target: { value: 'Oslo' } });
		await later();
		fireEvent.click(options()[0]);
		view.unmount();
		await act(async () => added({ name: 'Oslo' }));
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onAdd).not.toHaveBeenCalled();
	});
});

describe('hub-select, what it tells', () => {
	it('tells when it is entered, opened, searched, added to, taken from, emptied, closed and left', async () => {
		const told: string[] = [];
		const tell = (name: string) => () => void told.push(name);
		render(
			<HubSelect
				items={CITIES}
				bindLabel="name"
				multiple
				defaultValue={[CITIES[0]]}
				onFocus={tell('focus')}
				onOpen={tell('open')}
				onSearch={tell('search')}
				onAdd={tell('add')}
				onRemove={tell('remove')}
				onClear={tell('clear')}
				onClose={tell('close')}
				onBlur={tell('blur')}
			/>
		);
		await open();
		fireEvent.input(search(), { target: { value: 'lon' } });
		fireEvent.click(options()[0]);
		await later();
		fireEvent.click(document.querySelector('.hub-select__value-remove')!);
		fireEvent.click(document.querySelector('.hub-select__clear')!);
		act(() => search().blur());

		expect([...new Set(told)]).toEqual(['focus', 'open', 'search', 'add', 'close', 'remove', 'clear', 'blur']);
	});
});
