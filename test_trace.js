const fs = require('fs');

// We copy the exact body of repairHtml to trace it
const ALLOWED_TAGS = ['h2', 'h3', 'p', 'ul', 'li', 'strong', 'em', 'a', 'blockquote'];

function normalizeWhitespace(html) {
    html = html.replace(/&nbsp;/gi, ' ');
    html = html.replace(/\u00A0/g, ' ');
    html = html.replace(/\u202F/g, ' ');
    html = html.replace(/\u2007/g, ' ');
    html = html.replace(/\u2060/g, ' ');

    const zwChars = /[\u200B-\u200D\uFEFF]/g;
    html = html.replace(zwChars, '');

    html = html.replace(/[\u0000-\u001F\u007F-\u009F]/g, '');

    html = html.replace(/(?<![<>])[ \t]+/g, ' ');

    html = html.replace(/\n{3,}/g, '\n\n');

    return html;
}

function fixInvalidNesting(html) {
    const paraWithHeadingPattern = /(<p[^>]*>)([\s\S]*?)(<h[23][^>]*>)/gi;
    html = html.replace(paraWithHeadingPattern, (match, pOpen, content, heading) => {
        const contentTrimmed = content.trim();
        if (contentTrimmed && contentTrimmed.length > 0) {
            return `${pOpen}${contentTrimmed}</p>${heading}`;
        }
        return heading;
    });

    const headingEndInParaPattern = /(<\/h[23][^>]*>)([\s\S]*?)<\/p>/gi;
    html = html.replace(headingEndInParaPattern, (match, headingEnd, afterContent) => {
        const afterTrimmed = afterContent.trim();
        if (afterTrimmed) {
            return `${headingEnd}<p>${afterTrimmed}</p>`;
        }
        return headingEnd;
    });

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
        let result = '<ul>';
        if (remainingContent) {
            const parts = remainingContent.split(/\n\n|\n|(?<=[.!?])\s+/);
            for (const part of parts) {
                const partTrimmed = part.trim();
                if (partTrimmed) {
                    result += `<li>${partTrimmed}</li>`;
                }
            }
        }
        result += liMatches.join('') + '</ul>';
        return result;
    });

    const nestedBlockPattern = /<p[^>]*>[\s\S]*?<((?:div|section|article|header|footer|main|aside|ul|ol|blockquote|h[1-6]))[\s>]/gi;
    html = html.replace(nestedBlockPattern, (match, tag) => {
        return match.replace(`<p>`, `<p>`).replace(`<${tag}`, `</p><${tag}`);
    });

    return html;
}

function ensureWordPressCompatibility(html) {
    html = html.replace(/<h1[^>]*>/gi, '<h2>');
    html = html.replace(/<\/h1>/gi, '</h2>');

    html = html.replace(/<h[456][^>]*>/gi, '<h3>');
    html = html.replace(/<\/h[456]>/gi, '</h3>');

    const disallowedTags = /<\/?(?!h2|h3|p|ul|li|strong|em|a|blockquote)[a-z][a-z0-9-]*[^>]*>/gi;
    html = html.replace(disallowedTags, (match) => {
        if (match.startsWith('</')) {
            return '';
        }
        return '';
    });

    const hasBlockTag = /<(?:h2|h3|p|ul|li|blockquote)/i.test(html);
    if (!hasBlockTag && html.trim()) {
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

function ensureProperClosure(html) {
    const selfClosing = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'];
    let result = html;
    let iterations = 0;
    const maxIterations = 10;
    while (iterations < maxIterations) {
        const stack = [];
        const foundTags = [];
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
        let processed = '';
        let lastIndex = 0;
        for (const tagInfo of foundTags) {
            processed += result.slice(lastIndex, tagInfo.index);
            lastIndex = tagInfo.index + tagInfo.full.length;
            if (tagInfo.isClosing) {
                const tagIndex = stack.lastIndexOf(tagInfo.tag);
                if (tagIndex !== -1) {
                    while (stack.length > tagIndex + 1) {
                        const popped = stack.pop();
                        processed += `</${popped}>`;
                    }
                    stack.pop();
                    processed += tagInfo.full;
                }
            } else if (selfClosing.includes(tagInfo.tag)) {
                processed += tagInfo.full;
            } else {
                stack.push(tagInfo.tag);
                processed += tagInfo.full;
            }
        }
        processed += result.slice(lastIndex);
        while (stack.length > 0) {
            const tag = stack.pop();
            processed += `</${tag}>`;
        }
        if (processed === result) {
            break;
        }
        result = processed;
        iterations++;
    }
    result = result.replace(/<\/(\w+)>\s*<\/\1>/gi, '</$1>');
    result = result.replace(/<(?:p|li|blockquote)[^>]*>\s*<\/\1>/gi, '');
    return result;
}

let result = `<h2>What is OpenClaw and Why Do You Need Hosting?</h2>
<p>OpenClaw is a free, open-
source web interface that lets you chat with AI models like ChatGPT, Claude, and others from one place. It's like having your own private ChatGPT dashboard. But to use it 24/7, you need reliable hosting.</p>`;

console.log("Original:", result);
result = normalizeWhitespace(result);
console.log("\nAfter normalizeWhitespace:", result);
result = fixInvalidNesting(result);
console.log("\nAfter fixInvalidNesting:", result);
result = ensureWordPressCompatibility(result);
console.log("\nAfter ensureWordPressCompatibility:", result);
result = ensureProperClosure(result);
console.log("\nAfter ensureProperClosure:", result);
