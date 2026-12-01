import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';

// wp/v2 or extendify/v1
const API_NAMESPACE_RE = /^(?:\/)?(?:wp|extendify)\/v\d+(?:\/|$|\?)/i;

// Core's middleware reads these unparsed itself: per_page=-1 lists and media uploads.
const readsItsOwn = (options) =>
	options.parse === false ||
	/[?&]per_page=-1(?:&|$)/.test(options.path ?? options.url ?? '') ||
	/^\/?wp\/v2\/media(?:\?|$)/.test(options.path ?? '');

const BODY_KEPT = 300;

// An invalid_json report says nothing of what the site sent, so the start of it goes with the error.
export const parsed = async (response) => {
	if (response.status === 204) return null;
	const text = await response.text();
	try {
		return JSON.parse(text);
	} catch {
		throw {
			code: 'invalid_json',
			message: __('The response is not a valid JSON response.'),
			body: text.slice(0, BODY_KEPT),
		};
	}
};

apiFetch.use((options, next) => {
	if (!API_NAMESPACE_RE.test(options.path)) {
		return next(options);
	}

	const sent = {
		...options,
		headers: { ...options?.headers, 'X-Extendify': 'true' },
	};
	if (readsItsOwn(options)) return next(sent);

	// Unparsed, an error status throws the raw response; throw its body as apiFetch would.
	return next({ ...sent, parse: false }).then(parsed, async (error) => {
		if (typeof error?.text !== 'function') throw error;
		throw await parsed(error);
	});
});
