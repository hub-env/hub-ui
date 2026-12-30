/** Makes a textarea as tall as its text. The few pixels on top are its borders. */
export function fitHeight(el: HTMLTextAreaElement): void {
	el.style.height = '0';
	el.style.height = el.scrollHeight + 4 + 'px';
}
