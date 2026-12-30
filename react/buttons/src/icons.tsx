/** The three dots of an "more actions" button. */
export function MoreIcon({ className }: { className: string }) {
	return (
		<svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
			{[3, 8, 13].map((y) => (
				<circle key={y} cx="8" cy={y} r="1.4" />
			))}
		</svg>
	);
}
