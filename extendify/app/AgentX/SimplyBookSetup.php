<?php

/**
 * SimplyBook, set up before its abilities run.
 */

namespace Extendify\AgentX;

defined('ABSPATH') || die('No direct access.');

/**
 * Gives administrators the capability every SimplyBook ability checks.
 */
class SimplyBookSetup
{
    // phpcs:disable PSR12.Properties.ConstantVisibility.NotFound -- 7.0 floor: no const visibility
    const CAPABILITY = 'simplybook_manage';
    const CATEGORY = 'simplybook';
    const PAGE = 'admin.php?page=simplybook-integration';
    // phpcs:enable PSR12.Properties.ConstantVisibility.NotFound

    public static function register()
    {
        \add_action('admin_init', [self::class, 'grant']);
        \add_action('rest_api_init', [self::class, 'grant']);
    }

    // Blocks a non-admin request from changing roles; only administrators get it, as on activation.
    public static function grant()
    {
        if (!\class_exists('\\SimplyBook\\Bootstrap\\Plugin') || !\current_user_can('manage_options')) {
            return;
        }

        // An install that skipped SimplyBook's activation left every one of its abilities refused.
        $role = \get_role('administrator');
        if ($role && !$role->has_cap(self::CAPABILITY)) {
            $role->add_cap(self::CAPABILITY);
        }
    }

    public static function setupPage()
    {
        // Unconnected, every SimplyBook list comes back empty, read as a business with nothing to book.
        if (!\class_exists('\\SimplyBook\\Bootstrap\\Plugin') || \get_option('simplybook_onboarding_completed')) {
            return null;
        }

        return \admin_url(self::PAGE);
    }
}
