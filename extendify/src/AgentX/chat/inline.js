import { AdjustColors } from '@agentx/chat/AdjustColors';
import { DesignCard } from '@agentx/chat/DesignCard';
import { LayoutCard } from '@agentx/chat/LayoutCard';
import { OpenPage } from '@agentx/chat/OpenPage';
import { OptimizeCard } from '@agentx/chat/OptimizeCard';
import { DeleteAsk, PageAsk } from '@agentx/chat/PageCard';
import { PlanInline } from '@agentx/chat/PlanPanel';
import { ProductCard } from '@agentx/chat/ProductCard';
import { RestylePlan } from '@agentx/chat/RestylePlan';
import {
	abilityOf,
	fieldTypes,
	foundProductName,
	foundSwitcher,
	keyedType,
	useFieldTypesStore,
} from '@agentx/lib/abilities';
import { abilityContext } from '@agentx/lib/ability-context';
import { siteFrame } from '@agentx/lib/block-box';
import {
	useWeglotLanguagesStore,
	weglotLanguages,
} from '@agentx/lib/weglot-languages';
import { __, _x, sprintf } from '@wordpress/i18n';
import { getToolName } from 'ai';

// Only the newest of these stays open; the others fold.
export const FOLDING = ['adjust-design', 'choose-layout', 'adjust-colors'];

// Drawn as nothing, so a reply holding only these still shows the status line.
export const UNSEEN = [
	'what-can-i-do',
	'hand-back',
	'look-at-page',
	'redirect',
];

// Tools whose component stays in the conversation in place of their step, under the reply's text.
export const INLINE = {
	'adjust-design': DesignCard,
	'adjust-colors': AdjustColors,
	'choose-layout': LayoutCard,
	// Its list opens as a sheet, so the reply keeps only its line.
	'what-can-i-do': () => null,
	// Another workflow answers in the same reply, so the misfire shows nothing.
	'hand-back': () => null,
	'look-at-page': () => null,
	redirect: () => null,
	'confirm-page-status': PageAsk,
	'confirm-delete': DeleteAsk,
	'open-page': OpenPage,
	'show-plan': PlanInline,
	'restyle-site': RestylePlan,
};

const ABILITY_CARDS = {
	'woocommerce/product-create': ProductCard,
	'woocommerce/product-update': ProductCard,
	'imagify/optimize-media': OptimizeCard,
};

const productLabels = () => ({
	// translators: Label of the field for a product's name, on the AI Agent's form for adding or changing a WooCommerce product.
	name: _x('Name', 'product', 'extendify-local'),
	// translators: Label of the field for a product's price, on the AI Agent's form for adding or changing a WooCommerce product.
	regular_price: __('Price', 'extendify-local'),
	// translators: Label of the row for a product's picture, on the AI Agent's form for adding or changing a WooCommerce product.
	images: __('Image', 'extendify-local'),
	// translators: Label of the field for a product's discounted price, on the AI Agent's form for adding or changing a WooCommerce product.
	sale_price: __('Sale price', 'extendify-local'),
	// translators: Label of the field for a product's one- or two-sentence summary, on the AI Agent's form for adding or changing a WooCommerce product.
	short_description: __('Short description', 'extendify-local'),
	// translators: Label of the field for a product's full description, on the AI Agent's form for adding or changing a WooCommerce product.
	description: __('Description', 'extendify-local'),
});

const fieldLabels = () => ({
	// translators: Label of the menu on the AI Agent's form for adding a field to a form on the user's website; it picks what kind of field, like Dropdown or Email.
	type: __('Type', 'extendify-local'),
	// translators: Label of the box on the AI Agent's form for adding a field to a form on the user's website; it sets the new field's name shown on the form, like Birthdate.
	label: __('Label', 'extendify-local'),
	// translators: Label of the box on the AI Agent's form for adding a field to a form on the user's website; it sets the short help text shown under the new field.
	description: __('Description', 'extendify-local'),
	// translators: Label of the box on the AI Agent's form for adding a field to a form on the user's website; it sets the faint example text shown inside the new field until a visitor types.
	placeholder: __('Placeholder', 'extendify-local'),
	// translators: Label of the list on the AI Agent's form for adding a field like a dropdown to a form on the user's website; each item is one option a visitor can pick.
	choices: __('Choices', 'extendify-local'),
	// translators: Checkbox on the AI Agent's form for adding a field to a form on the user's website; when checked, a visitor has to fill in the field to send the form.
	required: __('Required', 'extendify-local'),
});

// WPForms Lite's, until the site's own list comes in.
const LITE_TYPES_TAKING = {
	placeholder: ['text', 'textarea', 'email', 'number'],
	choices: ['select', 'radio', 'checkbox'],
};

const typesTaking = (types, key) =>
	types
		? types
				.filter(({ properties = [] }) =>
					properties.some((each) => each.key === key),
				)
				.map(({ type }) => type)
		: LITE_TYPES_TAKING[key];

// A value missing from the list stays as sent, so what shows is what the plugin refuses.
const selectControl = (options, value) => ({
	type: 'select',
	options:
		!value || options.some((each) => each.value === value)
			? options
			: [...options, { value, label: value }],
	value,
});

const typeControl = (types, sent) =>
	selectControl(
		types.map(({ type, label }) => ({ value: type, label })),
		keyedType(sent, types),
	);

// A demo brings its own types, so the card looks the same on any site.
const fieldControls = ({ type }, demo) => {
	const types = demo?.fieldTypes ?? useFieldTypesStore.getState().types;
	if (!types) fieldTypes();
	return {
		...(types && { type: typeControl(types, type) }),
		description: { type: 'text' },
		placeholder: {
			type: 'text',
			when: { type: typesTaking(types, 'placeholder') },
		},
		choices: { type: 'choices', when: { type: typesTaking(types, 'choices') } },
	};
};

const productControls = () => ({ images: { type: 'image' } });

// Weglot's switcher versions list has names only, no labels.
const switcherDesigns = () =>
	Object.entries({
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form.
		default: _x('Default', 'language switcher design', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; the languages open as a list.
		default_dropdown: __('Dropdown', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; it flips between two languages.
		toggle: _x('Toggle', 'language switcher design', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; the languages show in a round bubble.
		bubble: __('Bubble', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; its buttons are slanted.
		skewed: __('Skewed', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; the languages slide open sideways.
		horizontal_expand: __('Horizontal expand', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; the languages slide open downward.
		vertical_expand: __('Vertical expand', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; a short line under the current language.
		underline_edge: __('Underline edge', 'extendify-local'),
		// translators: A design of the language switcher Weglot adds to the user's website, picked on the AI Agent's form; a full-width line under the current language.
		underline_full: __('Underline full', 'extendify-local'),
	}).map(([value, label]) => ({ value, label }));

const designName = (template) =>
	switcherDesigns().find(({ value }) => value === template)?.label ?? template;

// Weglot places a switcher by CSS selector, which the user knows only as part of the page.
const placeOf = (location) => {
	const target = location?.target?.trim();
	if (!target) return 'bottom';
	let found = null;
	try {
		found = siteFrame()?.contentDocument?.querySelector(target);
	} catch {
		// Weglot stores whatever selector it was given, valid or not.
	}
	if (found?.closest('header')) return 'header';
	if (found?.closest('footer')) return 'footer';
	return null;
};

const removeSwitcherAsk = ({ index, version }) => {
	const switcher = foundSwitcher(version, index);
	if (!switcher) return null;
	const name = switcher.name || designName(switcher.template);
	const asks = {
		// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it removes that switcher, which sits at the bottom of every page.
		bottom: __(
			'Remove the “%s” language switcher from the bottom of the page?',
			'extendify-local',
		),
		// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it removes that switcher from the website's header.
		header: __(
			'Remove the “%s” language switcher from the header?',
			'extendify-local',
		),
		// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it removes that switcher from the website's footer.
		footer: __(
			'Remove the “%s” language switcher from the footer?',
			'extendify-local',
		),
	};
	return sprintf(
		asks[placeOf(switcher.location)] ??
			// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it removes that switcher.
			__('Remove the “%s” language switcher?', 'extendify-local'),
		name,
	);
};

const moveSwitcherAsk = ({ index, version, location }) => {
	const switcher = foundSwitcher(version, index);
	if (!switcher) return null;
	const name = switcher.name || designName(switcher.template);
	const asks = {
		// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it moves that switcher to the bottom of every page.
		bottom: __(
			'Move the “%s” language switcher to the bottom of the page?',
			'extendify-local',
		),
		// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it moves that switcher into the website's header.
		header: __(
			'Move the “%s” language switcher to the header?',
			'extendify-local',
		),
		// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it moves that switcher into the website's footer.
		footer: __(
			'Move the “%s” language switcher to the footer?',
			'extendify-local',
		),
	};
	return sprintf(
		asks[placeOf(location)] ??
			// translators: %s is the name of a language switcher on the user's website, like Dropdown. The AI Agent asks this before it moves that switcher to another place on the page.
			__(
				'Move the “%s” language switcher to another place on the page?',
				'extendify-local',
			),
		name,
	);
};

const switcherLabels = () => ({
	// translators: Label of the menu on the AI Agent's form for adding a Weglot language switcher to the user's website; it picks how the switcher looks.
	template: __('Design', 'extendify-local'),
});

// Weglot's codes are lowercase and hyphenated, unlike pt_BR.
const weglotCode = (code) => String(code).toLowerCase().replaceAll('_', '-');

// Each language under its own name, as WordPress's Site Language menu shows it.
const languageOptions = (languages) => {
	const locale = document.documentElement.lang || undefined;
	return languages
		.map(({ code, localName }) => ({ value: code, label: localName }))
		.sort((a, b) => a.label.localeCompare(b.label, locale));
};

const languageControls = ({ language }) => {
	weglotLanguages();
	const { languages } = useWeglotLanguagesStore.getState();
	// Still loading, so a text box isn't swapped for a menu as the user looks.
	if (!languages)
		return { language: { type: 'select', options: [], loading: true } };
	if (!languages.length) return {};
	return {
		language: selectControl(
			languageOptions(languages),
			language && weglotCode(language),
		),
	};
};

const languageLabels = () => ({
	// translators: Label of the menu on the AI Agent's form for adding a language to the user's website with Weglot; it picks the language visitors can switch to.
	language: __('Language', 'extendify-local'),
});

const productOnPage = (id) => {
	const { pageProducts = [], viewedProduct } =
		abilityContext().woocommerce ?? {};
	return [viewedProduct, ...pageProducts].find((each) => each?.id === id)
		?.title;
};

// Fields each ability's form adds to the agent's, and ones it hides but still sends.
export const ABILITY_FORMS = {
	'woocommerce/product-create': {
		fields: [
			'name',
			'regular_price',
			'short_description',
			'description',
			'images',
		],
		hidden: ['product_type_alias'],
		defaults: { product_type_alias: 'physical' },
		labels: productLabels,
		controls: productControls,
	},
	// Its picture shows only when the agent asked for one, so a price change keeps a short form.
	'woocommerce/product-update': {
		hidden: ['product_type_alias'],
		labels: productLabels,
		controls: productControls,
		title: ({ id, name }) => productOnPage(id) || name || foundProductName(id),
	},
	// With nothing to fill in, it asks on the card that names its credits.
	'imagify/optimize-media': {
		hidden: ['media_id', 'media_filename', 'media_url', 'optimization_level'],
	},
	// Only the media library is optimized, so it asks on the Allow card.
	'imagify/bulk-optimize': {
		hidden: ['context', 'optimization_level'],
	},
	'imagify/restore-media': {
		hidden: ['media_id', 'media_filename', 'media_url'],
	},
	// A template's slug and the editor mode mean nothing to the user; the agent's picks still go.
	'charitable/create-campaign': {
		hidden: ['template', 'mode'],
	},
	// Where a field goes is field ids, which mean nothing on a form, so it asks on the Allow card.
	'extendify/wpforms-move-field': {
		hidden: ['position', 'next_to'],
	},
	// Typed over its key, a type's name like "dropdown" is refused, so it's picked by name.
	'wpforms/add-field': {
		fields: [
			'type',
			'label',
			'description',
			'placeholder',
			'choices',
			'required',
		],
		hidden: [
			'size',
			'label_hide',
			'default_value',
			'input_columns',
			'style',
			'extensions',
			'max_size',
			'max_file_number',
			'media_library',
		],
		labels: fieldLabels,
		controls: fieldControls,
	},
	// Weglot refuses a design name it doesn't have, so it's picked.
	'weglot/add-switcher': {
		hidden: ['name'],
		labels: switcherLabels,
		controls: ({ template }) => ({
			template: selectControl(switcherDesigns(), template),
		}),
	},
	// A switcher's list index and version mean nothing on a form, so it asks on the Allow card.
	'weglot/remove-switcher': {
		hidden: ['index', 'version'],
		ask: removeSwitcherAsk,
	},
	'weglot/move-switcher': {
		hidden: ['index', 'version'],
		ask: moveSwitcherAsk,
	},
	// Weglot refuses a code it doesn't know, so it's picked.
	'weglot/add-language': {
		hidden: ['published'],
		labels: languageLabels,
		controls: languageControls,
	},
};

export const inlineOf = (part) => {
	const name = getToolName(part);
	if (name in INLINE) return INLINE[name];
	if (part.state !== 'output-available') return null;
	const { canceled, refused, skipped, open } = part.output ?? {};
	if (canceled || refused || skipped || open) return null;
	return ABILITY_CARDS[abilityOf(name)] ?? null;
};
