// The paste schema keeps an href whatever its scheme, and a click here runs as the user.
const CLICKABLE = ['http:', 'https:', 'mailto:'];

export const withSafeLinks = (html) => {
	if (!html || !html.includes('<a')) return html;

	const doc = new DOMParser().parseFromString(html, 'text/html');
	for (const link of doc.querySelectorAll('a[href]')) {
		let scheme = null;
		try {
			scheme = new URL(link.getAttribute('href'), window.location.origin)
				.protocol;
		} catch {
			scheme = null;
		}
		if (!CLICKABLE.includes(scheme)) link.removeAttribute('href');
	}

	return doc.body.innerHTML;
};
