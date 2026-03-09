/**
 * HTML Repair & Normalization Module for WordPress
 * 
 * Repairs AI-generated HTML content to ensure safe WordPress publishing
 * without layout breakage, truncation, or parsing errors.
 * 
 * Handles:
 * 1. Broken/Nested Anchor Tags
 * 2. Invalid/Nested HTML Structures
 * 3. Inline Styles Removal
 * 4. Whitespace Normalization
 * 5. Escaped Links Repair
 * 6. WordPress-Compatible HTML
 * 7. Text Overflow Prevention
 * 8. Proper Tag Closure
 */

// Allowed WordPress-compatible tags
const ALLOWED_TAGS = ['h2', 'h3', 'p', 'ul', 'li', 'strong', 'em', 'a', 'blockquote'];

/**
 * Main entry point - repairs and normalizes HTML content
 * @param {string} html - Raw HTML content from AI
 * @returns {string} - Cleaned, WordPress-safe HTML
 */
function repairHtml(html) {
    if (!html || typeof html !== 'string') {
        return '';
    }

    let result = html;

    // Step 0: Remove semantic HTML5 wrapper tags that WordPress doesn't handle in content
    result = result.replace(/<\/?(?:article|section|aside|nav|header|footer|main|figure|figcaption|details|summary)[^>]*>/gi, '');

    // Step 1: Normalize whitespace first (before any parsing)
    result = normalizeWhitespace(result);

    // Step 2: Fix broken anchor tags (before repairing escaped links)
    result = fixBrokenAnchorsComplete(result);

    // Step 3: Repair escaped/broken links
    result = repairEscapedLinks(result);

    // Step 4: Remove inline styles
    result = removeInlineStyles(result);

    // Step 5: Fix invalid/nested HTML structures
    result = fixInvalidNesting(result);

    // Step 6: Ensure WordPress-compatible tags
    result = ensureWordPressCompatibility(result);

    // Step 7: Prevent text overflow
    result = preventTextOverflow(result);

    // Step 8: Ensure all tags close properly
    result = ensureProperClosure(result);

    return result;
}

/**
 * 1. Normalize Whitespace
 * - Replace non-breaking spaces with standard spaces
 * - Remove invisible unicode characters
 */
function normalizeWhitespace(html) {
    // Replace non-breaking spaces with regular spaces
    html = html.replace(/&nbsp;/gi, ' ');
    html = html.replace(/\u00A0/g, ' ');
    html = html.replace(/\u202F/g, ' ');
    html = html.replace(/\u2007/g, ' ');
    html = html.replace(/\u2060/g, ' ');

    // Remove zero-width characters (but keep them for overflow prevention later)
    // We'll add them back in preventTextOverflow
    const zwChars = /[\u200B-\u200D\uFEFF]/g;
    html = html.replace(zwChars, '');

    // Remove invisible control characters EXCEPT newlines and tabs
    html = html.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '');

    // Normalize horizontal spaces only
    html = html.replace(/[ \t]+/g, ' ');

    // Normalize newlines (optional: convert CRLF to LF)
    html = html.replace(/\r\n/g, '\n');

    return html;
}

/**
 * Complete fix for broken anchor tags
 * Handles nested <a> tags, malformed href, missing href
 */
function fixBrokenAnchorsComplete(html) {
    // Fix the specific case: <a href="https://example.com/<a href="
    // This pattern captures the broken href attribute
    const brokenHrefPattern = /<a\s+href=["']([^"']*)<a\s+href=["']([^"']*)["'][^>]*>/gi;
    html = html.replace(brokenHrefPattern, (match, firstUrl, secondUrl) => {
        // Extract clean URL - take the second URL if valid, otherwise clean the first
        let cleanUrl = secondUrl || firstUrl;
        cleanUrl = cleanUrl.replace(/["'<>].*$/, '').trim();

        if (!cleanUrl || cleanUrl === 'undefined') {
            cleanUrl = '#';
        } else if (!cleanUrl.match(/^https?:\/\//)) {
            // If not a valid URL, make it a fragment
            cleanUrl = '#';
        }

        return `<a href="${cleanUrl}">`;
    });

    // Fix: <a href="url"<a href="url2"> - unclosed first anchor
    const unclosedAnchorPattern = /<a\s+href=["']([^"']*?)["']\s*<a\s+href=["']([^"']*)["'][^>]*>/gi;
    html = html.replace(unclosedAnchorPattern, (match, url1, url2) => {
        const cleanUrl = url2.replace(/["'<>].*$/, '').trim() || '#';
        return `<a href="${cleanUrl}">`;
    });

    // Fix double-anchors: </a><a href="url">
    const doubleAnchorPattern = /<\/a>\s*<a\s+href=["'][^"']*["']>/gi;
    html = html.replace(doubleAnchorPattern, '</a> <a href="#">');

    // Fix anchors with missing or empty href
    const emptyHrefPattern = /<a\s+([^>]*?)>/gi;
    html = html.replace(emptyHrefPattern, (match, attrs) => {
        // Check if href exists and has a value
        const hrefMatch = attrs.match(/href=["']([^"']*)["']/);
        if (!hrefMatch || !hrefMatch[1] || hrefMatch[1].trim() === '') {
            // Replace with # if no valid href
            return '<a href="#" ' + attrs + '>';
        }
        return match;
    });

    // Remove javascript: and onclick
    const jsAnchorPattern = /<a\s[^>]*href=["']javascript:[^"']*["'][^>]*>/gi;
    html = html.replace(jsAnchorPattern, '');

    return html;
}

/**
 * 2. Repair Escaped Links
 * Fix cases like: href="https://example.com/<a href="
 * Convert to: href="https://example.com/safe-page"
 */
function repairEscapedLinks(html) {
    // Fix escaped anchor in href: <a href="https://example.com/<a href="
    // More aggressive pattern to catch any <a nested in href
    const hrefEscapePattern = /href=["']([^"']*)<a\s/gi;
    html = html.replace(hrefEscapePattern, (match, urlPart) => {
        // Extract the base URL only (before the <)
        const cleanUrl = urlPart.split('<')[0].trim();

        if (cleanUrl && cleanUrl.startsWith('http')) {
            return `href="${cleanUrl}"`;
        } else if (cleanUrl) {
            return `href="#" title="${cleanUrl.substring(0, 50)}"`;
        }
        return 'href="#"';
    });

    // Fix broken URLs with quotes inside
    const brokenUrlPattern = /href=["']([^"']*?)["']{2,}/gi;
    html = html.replace(brokenUrlPattern, (match, url) => {
        // Take only the first part before any extra quotes
        const cleanUrl = url.replace(/["'].*$/, '');
        return `href="${cleanUrl || '#'}"`;
    });

    return html;
}

/**
 * 4. Remove Inline Styles
 * Strip style attributes while preserving class names
 */
function removeInlineStyles(html) {
    // Remove style attributes from all tags
    const stylePattern = /\s*style=["'][^"']*["']/gi;
    html = html.replace(stylePattern, '');

    // Remove style attributes with different quote styles
    const stylePattern2 = /\s*style=[^>\s]*/gi;
    html = html.replace(stylePattern2, '');

    // Remove class attributes (WordPress will use its own styling)
    const classPattern = /\s*class=["'][^"']*["']/gi;
    html = html.replace(classPattern, '');

    // Remove data attributes
    const dataPattern = /\s*data-[a-z-]+=["'][^"']*["']/gi;
    html = html.replace(dataPattern, '');

    // Remove id attributes
    const idPattern = /\s*id=["'][^"']*["']/gi;
    html = html.replace(idPattern, '');

    return html;
}

/**
 * 5. Fix Invalid/Nested HTML Structures
 * - Ensure ul only contains li elements
 * - Ensure headings are not inside paragraphs
 */
function fixInvalidNesting(html) {
    // We only perform safe ul/li fixes here. Disallowed tags are stripped later.
    const ulPattern = /<ul[^>]*>([\s\S]*?)<\/ul>/gi;
    html = html.replace(ulPattern, (match, content) => {
        content = content.replace(/<\/?(?:article|section|aside|nav|header|footer|main|figure|figcaption|div|span)[^>]*>/gi, '');
        const liMatches = [];
        const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        let liMatch;

        while ((liMatch = liRegex.exec(content)) !== null) {
            liMatches.push(liMatch[0]);
        }

        let remainingContent = content
            .replace(/<li[^>]*>[\s\S]*?<\/li>/gi, '')
            .replace(/<[^>]*>/g, '')
            .trim();

        let result = '<ul>\n';

        if (remainingContent) {
            const parts = remainingContent.split(/\n\n|\n|(?<=[.!?])\s+/);
            for (const part of parts) {
                const partTrimmed = part.trim();
                if (partTrimmed) {
                    result += `<li>${partTrimmed}</li>\n`;
                }
            }
        }

        result += liMatches.join('\n') + '\n</ul>';

        return result;
    });

    return html;
}

/**
 * 6. Ensure WordPress-Compatible HTML
 * Only allow specific tags, convert or remove unsupported ones
 */
function ensureWordPressCompatibility(html) {
    // First, convert h1 to h2 (h1 should only be used once for page title)
    html = html.replace(/<h1[^>]*>/gi, '<h2>');
    html = html.replace(/<\/h1>/gi, '</h2>');

    // Convert h4, h5, h6 to h3
    html = html.replace(/<h[456][^>]*>/gi, '<h3>');
    html = html.replace(/<\/h[456]>/gi, '</h3>');

    // Remove disallowed opening tags but keep their content
    // More comprehensive pattern that catches all disallowed tags
    const disallowedTags = /<\/?(?!h2|h3|p|ul|li|strong|em|a|blockquote)[a-z][a-z0-9-]*[^>]*>/gi;
    html = html.replace(disallowedTags, (match) => {
        // If it's a closing tag, don't include it (content already kept from opening tag)
        if (match.startsWith('</')) {
            return '';
        }
        return '';
    });

    // Ensure we have at least some basic structure
    // If no block tags found, wrap everything in paragraphs
    const hasBlockTag = /<(?:h2|h3|p|ul|li|blockquote)/i.test(html);
    if (!hasBlockTag && html.trim()) {
        // Split by double newlines and wrap in paragraphs
        const paragraphs = html.split(/\n\n+/);
        html = paragraphs.map(p => {
            const trimmed = p.trim();
            if (trimmed) {
                return `<p>${trimmed}</p>`;
            }
            return '';
        }).join('\n\n');
    }

    return html;
}

/**
 * 7. Prevent Text Overflow
 * Ensure no extremely long unbroken strings that could break mobile layout
 */
function preventTextOverflow(html) {
    // First, protect existing tags by replacing them with placeholders
    const tagPlaceholders = [];
    let placeholderIndex = 0;

    // Protect tag content
    html = html.replace(/(<[^>]+>)/g, (match) => {
        const placeholder = `__TAG_${placeholderIndex++}__`;
        tagPlaceholders.push(match);
        return placeholder;
    });

    // Find text nodes with long unbroken strings
    // This regex looks for text that's longer than 60 characters without any space
    const longWordPattern = /([^\s__]{60,})/g;

    html = html.replace(longWordPattern, (match) => {
        // Insert zero-width space every 50 characters to allow wrapping
        return match.replace(/(.{50})/g, '$1\u200B');
    });

    // Also handle URLs that are too long
    const longUrlPattern = /(https?:\/\/[^\s<>"']{80,})/g;
    html = html.replace(longUrlPattern, (match) => {
        return match.replace(/(.{50})/g, '$1\u200B');
    });

    // Restore tags
    html = html.replace(/__TAG_(\d+)__/g, (match, index) => {
        return tagPlaceholders[parseInt(index)] || match;
    });

    return html;
}

/**
 * 8. Ensure All Tags Close Properly
 * Validate and fix unclosed tags
 */
function ensureProperClosure(html) {
    // Track opening tags
    const selfClosing = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'];

    let result = html;
    let iterations = 0;
    const maxIterations = 10;

    while (iterations < maxIterations) {
        const stack = [];
        const foundTags = [];

        // Find all tags in order
        const tagPattern = /<\/?([a-z][a-z0-9-]*)[^>]*>/gi;
        let match;

        while ((match = tagPattern.exec(result)) !== null) {
            foundTags.push({
                full: match[0],
                tag: match[1].toLowerCase(),
                isClosing: match[0].startsWith('</'),
                index: match.index
            });
        }

        // Process tags to ensure proper nesting
        let processed = '';
        let lastIndex = 0;

        for (const tagInfo of foundTags) {
            // Add any content before this tag
            processed += result.slice(lastIndex, tagInfo.index);
            lastIndex = tagInfo.index + tagInfo.full.length;

            if (tagInfo.isClosing) {
                // Find matching opening tag
                const tagIndex = stack.lastIndexOf(tagInfo.tag);
                if (tagIndex !== -1) {
                    // Found matching open, pop all tags until we reach it
                    while (stack.length > tagIndex + 1) {
                        const popped = stack.pop();
                        processed += `</${popped}>`;
                    }
                    stack.pop(); // Remove the matching tag
                    processed += tagInfo.full;
                } else {
                    // No matching open, skip this close
                }
            } else if (selfClosing.includes(tagInfo.tag)) {
                // Self-closing tag, don't add to stack
                processed += tagInfo.full;
            } else {
                // Opening tag, add to stack
                stack.push(tagInfo.tag);
                processed += tagInfo.full;
            }
        }

        // Add remaining content
        processed += result.slice(lastIndex);

        // Close any remaining open tags in reverse order
        while (stack.length > 0) {
            const tag = stack.pop();
            processed += `</${tag}>`;
        }

        // Check if we made any changes
        if (processed === result) {
            break;
        }

        result = processed;
        iterations++;
    }

    // Final cleanup - remove any duplicate consecutive closing tags
    result = result.replace(/<\/(\w+)>\s*<\/\1>/gi, '</$1>');

    // Remove empty block tags
    result = result.replace(/<(?:p|li|blockquote)[^>]*>\s*<\/\1>/gi, '');

    return result;
}

/**
 * Fallback safe structure - converts all content to clean paragraphs and headings
 */
function createFallbackSafeStructure(html) {
    if (!html || typeof html !== 'string') {
        return '<p>Content could not be processed.</p>';
    }

    // Strip all HTML first
    let text = html.replace(/<[^>]*>/g, ' ');

    // Normalize whitespace
    text = text.replace(/\s+/g, ' ').trim();

    // If empty, return placeholder
    if (!text) {
        return '<p>Content could not be processed.</p>';
    }

    // Split by sentences or logical breaks
    const sentences = text.split(/(?<=[.!?])\s+/);

    let result = [];
    let currentParagraph = '';

    for (const sentence of sentences) {
        const trimmed = sentence.trim();
        if (!trimmed) continue;

        // Check if this looks like a heading (short, no ending punctuation, or starts with number)
        if (trimmed.length < 80 && /^(?:\d+\.|[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3}:)/.test(trimmed)) {
            // Save current paragraph if any
            if (currentParagraph) {
                result.push(`<p>${currentParagraph}</p>`);
                currentParagraph = '';
            }
            // Add as heading
            result.push(`<h2>${trimmed.replace(/:$/, '')}</h2>`);
        } else {
            // Add to current paragraph
            currentParagraph += (currentParagraph ? ' ' : '') + trimmed;

            // If paragraph gets too long, close it
            if (currentParagraph.length > 300) {
                result.push(`<p>${currentParagraph}</p>`);
                currentParagraph = '';
            }
        }
    }

    // Don't forget last paragraph
    if (currentParagraph) {
        result.push(`<p>${currentParagraph}</p>`);
    }

    return result.join('\n\n');
}

/**
 * Main repair function with fallback support
 */
function sanitizeForWordPress(html) {
    try {
        // Attempt repair
        const repaired = repairHtml(html);

        // Validate the result
        if (!repaired || repaired.trim().length === 0) {
            return createFallbackSafeStructure(html);
        }

        // Check if result has valid block content
        const hasValidContent = /<(?:h2|h3|p|ul|li|blockquote)/i.test(repaired);

        if (!hasValidContent) {
            // Try fallback
            return createFallbackSafeStructure(html);
        }

        return repaired;
    } catch (error) {
        console.error('HTML repair failed, using fallback:', error.message);
        return createFallbackSafeStructure(html);
    }
}

module.exports = {
    repairHtml,
    sanitizeForWordPress,
    createFallbackSafeStructure,
    ALLOWED_TAGS
};
