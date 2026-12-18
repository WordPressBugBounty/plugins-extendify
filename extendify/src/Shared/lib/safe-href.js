// Feed links go straight into href, where a javascript: URL runs on click.
export const safeHref = (url) => {
	try {
		const { protocol } = new URL(url, window.location.href);
		return ['http:', 'https:'].includes(protocol) ? url : undefined;
	} catch {
		return undefined;
	}
};
