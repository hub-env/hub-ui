/* Written as bundlers look for it, to replace it with the text. */
declare const process: { env: { NODE_ENV?: string } };

/** Whether the application runs in development, where a warning reaches whoever writes it. */
export function inDevelopment(): boolean {
	try {
		return process.env.NODE_ENV !== 'production';
	} catch {
		/* Nobody has replaced it, and a browser has no `process`. */
		return false;
	}
}
