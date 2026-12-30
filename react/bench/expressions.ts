/** Works out the expressions of an Angular template, from the tree its compiler makes of them. */

export interface Names {
	/** Reads a name: a local of the template, a reference or a member of the component. */
	get(name: string): any;
	set(name: string, value: any): void;
	pipe(name: string): (...args: any[]) => any;
}

const BINARY: Record<string, (a: any, b: () => any) => any> = {
	'+': (a, b) => a + b(),
	'-': (a, b) => a - b(),
	'*': (a, b) => a * b(),
	'/': (a, b) => a / b(),
	'%': (a, b) => a % b(),
	'**': (a, b) => a ** b(),
	'==': (a, b) => a == b(),
	'!=': (a, b) => a != b(),
	'===': (a, b) => a === b(),
	'!==': (a, b) => a !== b(),
	'<': (a, b) => a < b(),
	'>': (a, b) => a > b(),
	'<=': (a, b) => a <= b(),
	'>=': (a, b) => a >= b(),
	'&&': (a, b) => a && b(),
	'||': (a, b) => a || b(),
	'??': (a, b) => a ?? b(),
	in: (a, b) => a in b()
};

const typeOf = (node: any): string => node.constructor.name.replace(/\$\d+$/, '');

export function evaluate(node: any, names: Names): any {
	const go = (child: any) => evaluate(child, names);
	const all = (children: any[]) =>
		children.flatMap((child) => (typeOf(child) === 'SpreadElement' ? [...go(child.expression)] : [go(child)]));
	switch (typeOf(node)) {
		case 'ASTWithSource':
			return go(node.ast);
		case 'EmptyExpr':
			return undefined;
		case 'LiteralPrimitive':
			return node.value;
		case 'LiteralArray':
			return all(node.expressions);
		case 'LiteralMap': {
			const result: Record<string, any> = {};
			node.keys.forEach((key: any, index: number) => {
				if (key.kind === 'spread') Object.assign(result, go(node.values[index]));
				else result[key.key] = go(node.values[index]);
			});
			return result;
		}
		case 'Interpolation':
			return node.strings
				.map(
					(text: string, index: number) =>
						text + (index < node.expressions.length ? (go(node.expressions[index]) ?? '') : '')
				)
				.join('');
		case 'TemplateLiteral':
			return node.elements
				.map(
					(element: any, index: number) =>
						element.text + (index < node.expressions.length ? go(node.expressions[index]) : '')
				)
				.join('');
		case 'ThisReceiver':
			return { [WHOLE]: true };
		case 'PropertyRead':
			return isImplicit(node.receiver) ? names.get(node.name) : go(node.receiver)[node.name];
		case 'SafePropertyRead':
			return go(node.receiver)?.[node.name];
		case 'KeyedRead':
			return go(node.receiver)[go(node.key)];
		case 'SafeKeyedRead':
			return go(node.receiver)?.[go(node.key)];
		case 'Call':
		case 'SafeCall': {
			const target = unwrap(node.receiver);
			const args = () => all(node.args);
			const safe = typeOf(node) === 'SafeCall';
			if (['PropertyRead', 'SafePropertyRead'].includes(typeOf(target)) && !isImplicit(target.receiver)) {
				const owner = go(target.receiver);
				if (owner == null && typeOf(target) === 'SafePropertyRead') return undefined;
				if (safe && owner[target.name] == null) return undefined;
				return owner[target.name](...args());
			}
			const called = go(target);
			return safe && called == null ? undefined : called(...args());
		}
		case 'Binary':
			if (/^(=|\+=|-=|\?\?=|\|\|=|&&=|\*=|\/=)$/.test(node.operation)) {
				const next =
					node.operation === '='
						? go(node.right)
						: BINARY[node.operation.slice(0, -1)](go(node.left), () => go(node.right));
				assign(node.left, next, names);
				return next;
			}
			return BINARY[node.operation](go(node.left), () => go(node.right));
		case 'Unary':
			return node.operator === '-' ? -go(node.expr) : +go(node.expr);
		case 'PrefixNot':
			return !go(node.expression);
		case 'TypeofExpression':
			return typeof go(node.expression);
		case 'VoidExpression':
			return void go(node.expression);
		case 'NonNullAssert':
		case 'ParenthesizedExpression':
			return go(node.expression);
		case 'Conditional':
			return go(node.condition) ? go(node.trueExp) : go(node.falseExp);
		case 'BindingPipe':
			return names.pipe(node.name)(go(node.exp), ...all(node.args));
		case 'Chain':
			return node.expressions.map(go).at(-1);
		default:
			throw new Error(`The bench does not know the expression ${typeOf(node)}`);
	}
}

const WHOLE = Symbol('this');
const unwrap = (node: any): any =>
	['NonNullAssert', 'ParenthesizedExpression', 'ASTWithSource'].includes(typeOf(node))
		? unwrap(node.expression ?? node.ast)
		: node;
const isImplicit = (node: any): boolean => ['ImplicitReceiver', 'ThisReceiver'].includes(typeOf(node));

/** Writes to what an expression names. A signal takes the value with `set`, as `[(x)]` does. */
export function assign(node: any, value: any, names: Names): void {
	const target = unwrap(node);
	if (typeOf(target) === 'KeyedRead') evaluate(target.receiver, names)[evaluate(target.key, names)] = value;
	else if (isImplicit(target.receiver)) names.set(target.name, value);
	else evaluate(target.receiver, names)[target.name] = value;
}

/** What `[(x)]="target"` does with a new value. */
export function assignModel(node: any, value: any, names: Names): void {
	const current = evaluate(node, names);
	if (typeof current === 'function' && typeof current.set === 'function') current.set(value);
	else assign(node, value, names);
}
