/** What a form value selects: none, one entry, or every entry under `multiple`. */
export function toPanelSelection(value: unknown, multiple: boolean): unknown[] {
	if (value == null) {
		return [];
	}
	const list = Array.isArray(value) ? value : [value];
	return multiple ? [...list] : list.slice(0, 1);
}

/** The value the form receives for the active panels, without repeated entries. */
export function fromPanelSelection(
	values: unknown[],
	multiple: boolean,
	compare: (a: unknown, b: unknown) => boolean
): unknown {
	const unique = values.filter((value, index) => values.findIndex((other) => compare(other, value)) === index);
	return multiple ? unique : (unique[0] ?? null);
}

/**
 * Splits the headers of a `multiple` strip into blocks: every active panel starts one, and
 * the inactive headers that follow stay in it until the next active panel.
 */
export function panelHeaderGroups<T>(panels: T[], active: (panel: T) => boolean): Array<{ activePanel?: T; headers: T[] }> {
	if (!panels.length) {
		return [];
	}
	const starts = panels.map((panel, index) => (active(panel) ? index : -1)).filter((index) => index !== -1);
	if (!starts.length) {
		return [{ headers: panels }];
	}
	return starts.map((start, group) => ({
		activePanel: panels[start],
		headers: panels.slice(group === 0 ? 0 : start, starts[group + 1] ?? panels.length)
	}));
}
