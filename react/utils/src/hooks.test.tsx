import { act, render, renderHook } from '@testing-library/react';
import { createContext, forwardRef, StrictMode, useContext, useEffect, useState, version, type ReactNode } from 'react';
import {
	closest,
	equals,
	generateUniqueId,
	getActiveElement,
	getValue,
	getValueInRange,
	HUB_TOOLTIP_ADAPTER,
	HUB_TRANSLATION_PREFIX,
	HUB_TRANSLATION_SOURCE,
	hubCompleteTransition,
	hubRunTransition,
	HubTooltipProvider,
	HubTranslationAdapterProvider,
	HubTranslationProvider,
	interpolateString,
	isDefined,
	isInteger,
	isNumber,
	isObject,
	isPromise,
	isString,
	mergeDeep,
	padNumber,
	reflow,
	regExpEscape,
	removeAccents,
	toInteger,
	toString,
	useHubDebouncedValue,
	useHubScrollBar,
	useHubTranslation,
	createHubOverlay,
	createHubTranslation,
	createNativeDragImage,
	HubHost,
	hubDragDrop,
	hubIsObservable,
	hubMergeRefs,
	HubOutletProvider,
	HubOutletScope,
	hubStreamOf,
	PopupService,
	useHubHandle,
	useHubOutletScope,
	useHubUnwrapAsync
} from './index';

interface CounterHandle {
	readonly count: number;
	add(step: number): number;
}

const Counter = forwardRef<CounterHandle, { times?: number }>(function Counter({ times = 1 }, ref) {
	const [count, setCount] = useState(0);
	useHubHandle(ref, {
		get count() {
			return count;
		},
		add: (step) => {
			setCount(count + step * times);
			return count + step * times;
		}
	});
	return <output>{count}</output>;
});

describe('useHubHandle', () => {
	it('gives the same object on every render, so it can be kept in a state', () => {
		const given: Array<CounterHandle | null> = [];
		let paints = 0;
		const Parent = () => {
			const [handle, setHandle] = useState<CounterHandle | null>(null);
			given.push(handle);
			paints++;
			return <Counter ref={setHandle} />;
		};
		render(<Parent />);
		expect(given).toEqual([null, expect.anything()]);

		act(() => void given[1]!.add(1));
		expect(paints).toBe(2);
	});

	it('gives the same object to a function that is new on every render', () => {
		const given = new Set<CounterHandle>();
		const { rerender } = render(<Counter ref={(handle) => void (handle && given.add(handle))} />);
		rerender(<Counter ref={(handle) => void (handle && given.add(handle))} />);
		expect(given.size).toBe(1);
	});

	it('acts on the last render, also through a method that was taken out before', () => {
		let handle!: CounterHandle;
		const keep = (given: CounterHandle | null) => {
			if (given) handle = given;
		};
		const { container, rerender } = render(<Counter ref={keep} />);
		const { add } = handle;
		act(() => void add(1));
		expect(handle.count).toBe(1);

		rerender(<Counter ref={keep} times={10} />);
		let answer = 0;
		act(() => {
			answer = add(2);
		});
		expect(answer).toBe(21);
		expect(container.textContent).toBe('21');
	});
});

describe('useHubUnwrapAsync with a plain value written in place', () => {
	it('returns it without painting forever', () => {
		let paints = 0;
		const { result } = renderHook(() => (paints++, useHubUnwrapAsync([1, 2])));
		expect(result.current).toEqual([1, 2]);
		expect(paints).toBe(1);
	});
});

describe('hubMergeRefs', () => {
	it('runs the cleanup a ref returns and never hands it a null', () => {
		const calls: string[] = [];
		const own = { current: null as HTMLDivElement | null };
		const theirs = (element: HTMLDivElement | null) => {
			calls.push(element ? 'set' : 'null');
			return () => void calls.push('cleanup');
		};
		const { unmount } = render(<div ref={hubMergeRefs<HTMLDivElement>(own, theirs)} />);
		unmount();
		expect(own.current).toBeNull();
		expect(calls).toEqual(version.startsWith('18') ? ['set', 'null'] : ['set', 'cleanup']);
	});

	it('gives a function for a single ref object too', () => {
		expect(typeof hubMergeRefs({ current: null }, undefined)).toBe('function');
	});
});

describe('HubHost enumerated attributes', () => {
	it('keeps an element draggable, and writes false as false', () => {
		const { container, rerender } = render(<HubHost as="hub-test" draggable spellCheck={false} contentEditable={false} />);
		const element = container.querySelector('hub-test')!;
		expect(element.getAttribute('draggable')).toBe('true');
		expect(element.getAttribute('spellcheck')).toBe('false');
		expect(element.getAttribute('contenteditable')).toBe('false');

		rerender(<HubHost as="hub-test" draggable={false} />);
		expect(element.getAttribute('draggable')).not.toBe('true');
	});
});

describe('hubIsObservable', () => {
	it('knows the streams of the package', () => {
		expect(hubIsObservable(createHubTranslation().translationObserver)).toBe(true);
		expect(hubIsObservable(hubStreamOf(1))).toBe(true);
		expect(hubIsObservable({ subscribe: () => undefined })).toBe(false);
	});
});

describe('hubDragDrop', () => {
	it('tells nobody when the target stays the same', () => {
		const listener = vi.fn();
		const stop = hubDragDrop.subscribe(listener);
		hubDragDrop.setTarget(null);
		expect(listener).not.toHaveBeenCalled();
		stop();
	});

	it('gives the new image when the last one was destroyed a moment before', async () => {
		const place = document.body.appendChild(document.createElement('div'));
		const first = await act(async () => createNativeDragImage(() => <b>one</b>, {}, place));
		const second = await act(async () => {
			first!.destroy();
			return createNativeDragImage(() => <b>two</b>, {}, place);
		});
		expect(second?.node.textContent).toBe('two');
		expect(place.childElementCount).toBe(1);
		await act(async () => second!.destroy());
		place.remove();
	});
});

describe('PopupService', () => {
	it('shows the window opened right after closing the last one', async () => {
		const Window = forwardRef<HTMLDivElement, { children?: ReactNode }>(({ children }, ref) => (
			<div ref={ref} className="popup-test">
				{children}
			</div>
		));
		const popup = new PopupService(Window);
		await act(async () => void popup.open('one'));
		await act(async () => {
			popup.close();
			popup.open('two');
		});
		const window = document.querySelector('.popup-test')!;
		expect(window.textContent).toBe('two');
		expect(window.classList.contains('show')).toBe(true);
		await act(async () => void popup.close());
		expect(document.querySelector('.popup-test')).toBeNull();
	});
});

describe('HubOutletProvider and HubOutletScope', () => {
	const Theme = createContext('page');
	const Reads = () => <i className="reads">{useContext(Theme)}</i>;

	it('is found by what a component opens as it mounts', async () => {
		function Opens() {
			useEffect(() => {
				const overlay = createHubOverlay().create();
				overlay.attach(<Reads />);
				return () => overlay.dispose();
			}, []);
			return null;
		}
		const { unmount } = render(
			<Theme.Provider value="application">
				<HubOutletProvider>
					<Opens />
				</HubOutletProvider>
			</Theme.Provider>
		);
		await act(async () => {});
		expect(document.querySelector('.reads')!.textContent).toBe('application');
		unmount();
	});

	it('paints in its own tree what is opened through the scope, also in strict mode', async () => {
		const target = document.body.appendChild(document.createElement('div'));
		function Opens() {
			const scope = useHubOutletScope();
			useEffect(() => {
				const entry = scope!.open(<Reads />, target);
				return () => entry.close();
			}, [scope]);
			return null;
		}
		const view = render(
			<StrictMode>
				<HubOutletScope>
					<Theme.Provider value="page">
						<Opens />
					</Theme.Provider>
				</HubOutletScope>
			</StrictMode>
		);
		await act(async () => {});
		expect(target.querySelectorAll('.reads')).toHaveLength(1);
		view.unmount();
		expect(target.childElementCount).toBe(0);
		target.remove();
	});
});

describe('value helpers', () => {
	it('tells what a value is, a numeric string counting as a number', () => {
		expect([isString('a'), isString(1), isNumber(1), isNumber('1'), isDefined(0), isDefined(null)]).toEqual([
			true,
			false,
			true,
			true,
			true,
			false
		]);
		expect([isInteger(2), isInteger(2.5), isPromise(Promise.resolve()), isPromise({})].map(Boolean)).toEqual([
			true,
			false,
			true,
			false
		]);
		expect([isObject({}), isObject([]), isObject(null)].map(Boolean)).toEqual([true, false, false]);
	});

	it('converts, limits and writes values', () => {
		expect([toInteger('42.9'), toString(null), toString(3)]).toEqual([42, '', '3']);
		expect([getValueInRange(10, 5), getValueInRange(-1, 5), getValueInRange(1, 5, 2)]).toEqual([5, 0, 2]);
		expect([padNumber(5), padNumber(12)]).toEqual(['05', '12']);
		expect(new RegExp(regExpEscape('a.b(c)')).test('a.b(c)')).toBe(true);
		expect(removeAccents('niño café')).toBe('nino cafe');
		expect(interpolateString('Hello {{ name }}', { name: 'Ana' })).toBe('Hello Ana');
		expect(generateUniqueId(8)).toHaveLength(8);
	});

	it('compares, reads and merges objects', () => {
		expect([equals({ a: [1] }, { a: [1] }), equals({ a: 1 }, { a: 2 })]).toEqual([true, false]);
		expect(getValue({ a: { b: 1 } }, 'a.b')).toBe(1);
		expect(mergeDeep({ a: { b: 1 } }, { a: { c: 2 } })).toEqual({ a: { b: 1, c: 2 } });
	});

	it('reads the page: closest ancestor, reflow and focused element', () => {
		const { container } = render(
			<div className="outer">
				<input />
			</div>
		);
		const input = container.querySelector('input')!;
		input.focus();
		expect(closest(input, '.outer')).toBe(container.firstElementChild);
		expect(reflow(input)).not.toBeNull();
		expect(getActiveElement()).toBe(input);
	});
});

describe('useHubDebouncedValue', () => {
	it('gives the value once it stops changing', () => {
		vi.useFakeTimers();
		const { result, rerender } = renderHook(({ value }) => useHubDebouncedValue(value, 100), {
			initialProps: { value: 'a' }
		});
		rerender({ value: 'b' });
		act(() => void vi.advanceTimersByTime(99));
		rerender({ value: 'c' });
		act(() => void vi.advanceTimersByTime(99));
		expect(result.current).toBe('a');
		act(() => void vi.advanceTimersByTime(1));
		expect(result.current).toBe('c');
		vi.useRealTimers();
	});
});

describe('useHubScrollBar', () => {
	it('stops the page from scrolling and puts it back', () => {
		const before = document.body.getAttribute('style');
		vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(window.innerWidth - 15);
		const { result } = renderHook(() => useHubScrollBar());
		const revert = result.current.hide();
		expect(document.body.getAttribute('style')).not.toBe(before);
		revert();
		expect(document.body.getAttribute('style') || null).toBe(before);
		vi.restoreAllMocks();
	});
});

describe('transitions', () => {
	it('waits for the end of the transition, or ends it when asked to', () => {
		const element = document.body.appendChild(document.createElement('div'));
		element.style.transitionProperty = 'opacity';
		element.style.transitionDuration = '1s';
		element.style.transitionDelay = '0s';
		for (const end of [() => element.dispatchEvent(new Event('transitionend')), () => hubCompleteTransition(element)]) {
			const ended = vi.fn();
			const cleared = vi.fn();
			hubRunTransition(
				element,
				({ classList }) => {
					classList.add('moving');
					return cleared;
				},
				{ animation: true, runningTransition: 'continue' }
			).subscribe(ended);
			expect(element.classList.contains('moving')).toBe(true);
			expect(ended).not.toHaveBeenCalled();
			end();
			expect(cleared).toHaveBeenCalledOnce();
			expect(ended).toHaveBeenCalledOnce();
		}
		element.remove();
	});
});

describe('what a provider gives to whoever asks', () => {
	it('changes the tooltip adapter of the components inside', () => {
		const adapter = { attach: vi.fn() };
		const { result } = renderHook(() => useContext(HUB_TOOLTIP_ADAPTER), {
			wrapper: ({ children }) => <HubTooltipProvider adapter={adapter}>{children}</HubTooltipProvider>
		});
		expect(result.current).toBe(adapter);
	});

	it('looks under the namespace of the prefix first and then without it', () => {
		const { result } = renderHook(() => useHubTranslation().translate, {
			wrapper: ({ children }) => (
				<HubTranslationProvider
					dictionaries={{ en: { HUBUI: { TABLE: { search: 'Find' } }, search: 'Search', other: 'Other' } }}
				>
					<HUB_TRANSLATION_PREFIX.Provider value="HUBUI.TABLE">{children}</HUB_TRANSLATION_PREFIX.Provider>
				</HubTranslationProvider>
			)
		});
		expect([result.current('search'), result.current('other')]).toEqual(['Find', 'Other']);
	});

	it('hands over the source of the application', () => {
		const source = { subscribe: () => ({ unsubscribe: () => undefined }) };
		const { result } = renderHook(() => useContext(HUB_TRANSLATION_SOURCE), {
			wrapper: ({ children }) => <HubTranslationAdapterProvider source={source}>{children}</HubTranslationAdapterProvider>
		});
		expect(result.current).toBe(source);
	});
});
