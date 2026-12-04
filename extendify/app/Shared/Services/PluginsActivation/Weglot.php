<?php

namespace Extendify\Shared\Services\PluginsActivation;

defined('ABSPATH') || die('No direct access.');

use Extendify\Constants;
use Extendify\PartnerData;

class Weglot extends PluginActivation
{
    // phpcs:ignore PSR12.Properties.ConstantVisibility.NotFound
    const SETUP_ABILITY = 'weglot/setup';
    // phpcs:ignore PSR12.Properties.ConstantVisibility.NotFound
    const INVITE_ABILITY = 'weglot/invite-owner';
    // phpcs:ignore PSR12.Properties.ConstantVisibility.NotFound
    const FIRST_TRANSLATION_ABILITY = 'weglot/request-first-translation';
    // phpcs:ignore PSR12.Properties.ConstantVisibility.NotFound
    const KEY_OPTION = 'weglot-translate-api_key_private';

    public static function register()
    {
        // Weglot keeps its abilities off by default; the agent and MCP need them.
        \add_filter('weglot_abilities_enabled', '__return_true');
    }

    public static function slug(): string
    {
        return 'weglot';
    }

    public static function isEligible(): bool
    {
        return !\get_option(self::KEY_OPTION) && self::hasAbilities();
    }

    public static function createAccount(\WP_REST_Request $request): \WP_REST_Response
    {
        if (!static::isActive()) {
            return static::pluginNotActiveResponse();
        }

        if (!self::hasAbilities()) {
            return new \WP_REST_Response([
                'code' => 'weglot_abilities_unavailable',
                'message' => \__('This Weglot version cannot create a project.', 'extendify-local'),
            ], 424);
        }

        // A retry after a failed invite would otherwise create a second project.
        if (!\get_option(self::KEY_OPTION)) {
            $connected = self::connectProject();
            if (\is_wp_error($connected)) {
                return self::errorResponse($connected);
            }
        }

        $result = \wp_get_ability(self::INVITE_ABILITY)->execute([
            'email' => \sanitize_email($request->get_param('email')),
        ]);

        if (\is_wp_error($result)) {
            return self::errorResponse($result);
        }

        return new \WP_REST_Response($result);
    }

    /**
     * @return true|\WP_Error
     */
    private static function connectProject()
    {
        $response = \wp_remote_post(Constants::AI_HOST . '/api/plugins/weglot/project', [
            'headers' => ['Content-Type' => 'application/json'],
            'body' => \wp_json_encode(array_filter([
                'siteId' => \get_option('extendify_site_id'),
                'partnerId' => PartnerData::$id,
                'website' => \home_url(),
                'sourceLocale' => \get_locale(),
                'targetLocale' => \get_option('extendify_weglot_target_locale'),
            ])),
        ]);

        if (\is_wp_error($response)) {
            return $response;
        }

        $status = \wp_remote_retrieve_response_code($response);
        $key = json_decode(\wp_remote_retrieve_body($response), true)['key'] ?? null;
        if ($status !== 200 || !$key) {
            return new \WP_Error(
                'weglot_project_failed',
                \__('The Weglot project could not be created.', 'extendify-local'),
                ['status' => $status >= 400 ? $status : 502]
            );
        }

        $ability = \wp_get_ability(self::SETUP_ABILITY);
        $result = $ability->execute(['api_key' => $key]);
        if (\is_wp_error($result) && $result->get_error_code() === 'weglot_settings_not_saved') {
            $result = $ability->execute(['api_key' => $key]);
        }

        if (\is_wp_error($result)) {
            return $result;
        }

        // Errors are ignored: the project is connected and the owner can translate from Weglot.
        if (!empty($result['languages']) && \wp_has_ability(self::FIRST_TRANSLATION_ABILITY)) {
            \wp_get_ability(self::FIRST_TRANSLATION_ABILITY)->execute();
        }

        return true;
    }

    private static function errorResponse(\WP_Error $error): \WP_REST_Response
    {
        return new \WP_REST_Response([
            'code' => $error->get_error_code(),
            'message' => $error->get_error_message(),
        ], (int) ($error->get_error_data()['status'] ?? 500));
    }

    private static function hasAbilities(): bool
    {
        return \function_exists('wp_has_ability')
            && \wp_has_ability(self::SETUP_ABILITY)
            && \wp_has_ability(self::INVITE_ABILITY);
    }
}
