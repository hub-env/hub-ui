import { DEFAULT_LIST_OPTIONS, type ListRows } from '../../../projects/paginable/src/lib/components/list/list-tree';

/** What the list keeps of one row: what the person has done with it, and the rows under it. */
export interface ListNode {
	selected: boolean;
	collapsed: boolean;
	data: any;
	children: ListNode[];
}

/** How the shared rules of the list read a node. */
export const NODE_ROWS: ListRows<ListNode> = {
	data: (node) => node.data,
	selected: (node) => !!node.selected,
	select: (node, selected) => void (node.selected = selected),
	children: (node) => node.children
};

/**
 * One node for each item and its children. An item with `selected`, `collapsed` or `data` of its
 * own starts with them.
 */
export function buildNodes(
	items: ReadonlyArray<any>,
	collapsed: boolean | undefined = DEFAULT_LIST_OPTIONS.collapsed,
	bindChildren: string
): ListNode[] {
	return Object.keys(items).map((key) => {
		const item: any = items[key as unknown as number];
		const own = typeof item === 'object' && item !== null ? item : {};
		const nested = item?.[bindChildren];
		return {
			selected: 'selected' in own ? own.selected : false,
			collapsed: 'collapsed' in own ? own.collapsed : !!collapsed,
			data: 'data' in own ? own.data : item,
			children: nested?.length ? buildNodes(nested, collapsed, bindChildren) : []
		};
	});
}
