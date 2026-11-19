<?php

/**
 * Store currency.
 */

namespace Extendify\AutoLaunch\Services;

defined('ABSPATH') || die('No direct access.');

/**
 * Sets a new store's currency from the site language, for Masteriyo and WooCommerce.
 */
class StoreCurrency
{
    // Arabic spans many currencies, and US English is both plugins' USD default.
    // phpcs:ignore PSR12.Properties.ConstantVisibility.NotFound -- 7.0 floor: no const visibility
    const BY_LOCALE = [
        'ary' => 'MAD',
        'bg_BG' => 'EUR',
        'ca' => 'EUR',
        'cs_CZ' => 'CZK',
        'da_DK' => 'DKK',
        'de_CH' => 'CHF',
        'de_DE' => 'EUR',
        'el' => 'EUR',
        'en_GB' => 'GBP',
        'es_CO' => 'COP',
        'es_ES' => 'EUR',
        'es_MX' => 'MXN',
        'et' => 'EUR',
        'eu' => 'EUR',
        'fi' => 'EUR',
        'fr_BE' => 'EUR',
        'fr_CA' => 'CAD',
        'fr_FR' => 'EUR',
        'he_IL' => 'ILS',
        'hi_IN' => 'INR',
        'hu_HU' => 'HUF',
        'id_ID' => 'IDR',
        'it_IT' => 'EUR',
        'ja' => 'JPY',
        'lt_LT' => 'EUR',
        'lv' => 'EUR',
        'nb_NO' => 'NOK',
        'nl_BE' => 'EUR',
        'nl_NL' => 'EUR',
        'nl_NL_formal' => 'EUR',
        'pl_PL' => 'PLN',
        'pt_BR' => 'BRL',
        'pt_PT' => 'EUR',
        'ro_RO' => 'RON',
        'ru_RU' => 'RUB',
        'sk_SK' => 'EUR',
        'sr_RS' => 'RSD',
        'sv_SE' => 'SEK',
        'tr_TR' => 'TRY',
        'uk' => 'UAH',
        'vi' => 'VND',
    ];

    /**
     * @param string $locale - A WordPress locale.
     * @return string|null - Its currency code, or null when it has no single one.
     */
    public static function forLocale($locale)
    {
        return self::BY_LOCALE[$locale] ?? null;
    }

    /**
     * @return string|null - The currency set, or null when the site language has none.
     */
    public static function apply()
    {
        $code = self::forLocale(\get_locale());
        if (!$code) {
            return null;
        }

        if (function_exists('masteriyo_set_setting') && !self::holds('mto-course')) {
            \masteriyo_set_setting('payments.currency.currency', $code);
        }

        if (class_exists('WooCommerce') && !self::holds('product')) {
            \update_option('woocommerce_currency', $code);
        }

        return $code;
    }

    // A store with something in it already sells in the currency its owner chose.
    private static function holds($postType)
    {
        return (bool) \get_posts([
            'post_type' => $postType,
            'post_status' => 'any',
            'numberposts' => 1,
            'fields' => 'ids',
        ]);
    }
}
