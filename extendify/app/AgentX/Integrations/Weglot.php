<?php

/**
 * Weglot Integration.
 */

namespace Extendify\AgentX\Integrations;

defined('ABSPATH') || die('No direct access.');

class Weglot
{
    public static function showSwitcher()
    {
        // Weglot registers its script at the default priority.
        \add_action('wp_enqueue_scripts', [self::class, 'keepSwitcher'], 11);
    }

    public static function keepSwitcher()
    {
        // Weglot hides its language switcher on any page inside an iframe, like the agent's frame.
        \wp_add_inline_script(
            'wp-weglot-js',
            'if (window.WeglotSwitcherControl) window.WeglotSwitcherControl.hideSwitchers = false;'
        );
    }
}
