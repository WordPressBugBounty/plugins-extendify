<?php

/**
 * Caption a picture.
 */

namespace Extendify\AgentX\Edits;

defined('ABSPATH') || die('No direct access.');

/**
 * Writes the words an image shows under it, its caption, in the figure's figcaption, or takes them off when empty.
 * A gallery's pictures are image blocks too, so each takes its own.
 */
class Caption extends Edit
{
    // phpcs:disable PSR12.Properties.ConstantVisibility.NotFound -- 7.0 floor: no const visibility
    const REPORT = 'caption';
    // A caption keeps the few inline tags the editor's caption field allows.
    const INLINE = ['strong' => [], 'em' => [], 'br' => [], 'a' => ['href' => true]];
    // phpcs:enable PSR12.Properties.ConstantVisibility.NotFound

    public static function apply(array $blocks, array $path, array $args, array $context)
    {
        $block = Tree::blockAt($blocks, $path);
        $html = (string) ($block['innerHTML'] ?? '');
        if ($block['blockName'] !== 'core/image' || strpos($html, '</figure>') === false) {
            return self::refuse('no_image', 'Only a picture takes a caption.');
        }

        $caption = trim(\wp_kses((string) ($args['caption'] ?? ''), self::INLINE));
        $html = preg_replace('#<figcaption\b[^>]*>.*?</figcaption>#s', '', $html);
        if ($caption !== '') {
            $html = preg_replace(
                '#</figure>(\s*)$#',
                '<figcaption class="wp-element-caption">' . $caption . '</figcaption></figure>$1',
                $html,
                1
            );
        }

        $changed = $block;
        $changed['innerHTML'] = $html;
        $changed['innerContent'] = [$html];
        return ['blocks' => Tree::setAt($blocks, $path, $changed), 'at' => $path, 'block' => $path];
    }
}
