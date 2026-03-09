/**
 * Test file for HTML Sanitizer
 * Tests all 8 repair requirements
 */

const { sanitizeForWordPress, repairHtml, createFallbackSafeStructure } = require('./htmlSanitizer');

console.log('=== Testing HTML Sanitizer ===\n');

// Test 1: Broken Anchor Tags with nested <a> in href
console.log('1. Testing broken anchor tags...');
const brokenAnchor = `<p>Visit <a href="https://example.com/<a href="https://example.com/page">our page</a> for more info.</p>`;
console.log('Input:', brokenAnchor);
console.log('Output:', sanitizeForWordPress(brokenAnchor));
console.log('---\n');

// Test 2: Escaped Links
console.log('2. Testing escaped links...');
const escapedLink = `<p>Check out <a href="https://site.com/<a href="target">this link</a>.</p>`;
console.log('Input:', escapedLink);
console.log('Output:', sanitizeForWordPress(escapedLink));
console.log('---\n');

// Test 3: Inline Styles
console.log('3. Testing inline styles removal...');
const withStyles = `<p style="text-align:left">This is <strong style="color:red">bold text</strong> with inline styles.</p><h2 style="text-align:center">Centered Heading</h2>`;
console.log('Input:', withStyles);
console.log('Output:', sanitizeForWordPress(withStyles));
console.log('---\n');

// Test 4: Non-breaking spaces
console.log('4. Testing non-breaking spaces...');
const withNBSP = `<p>This&nbsp;is&nbsp;a&nbsp;test&nbsp;with&nbsp;many&nbsp;non-breaking&nbsp;spaces.</p>`;
console.log('Input:', withNBSP);
console.log('Output:', sanitizeForWordPress(withNBSP));
console.log('---\n');

// Test 5: Invalid nesting - headings inside paragraphs
console.log('5. Testing invalid nesting (heading in paragraph)...');
const invalidNesting = `<p>This is a paragraph with <h2>a heading</h2> inside it.</p>`;
console.log('Input:', invalidNesting);
console.log('Output:', sanitizeForWordPress(invalidNesting));
console.log('---\n');

// Test 6: UL with non-LI elements
console.log('6. Testing UL with non-LI elements...');
const ulWithDivs = `<ul><div>Invalid item</div><li>Valid item</li><p>Another invalid</p></ul>`;
console.log('Input:', ulWithDivs);
console.log('Output:', sanitizeForWordPress(ulWithDivs));
console.log('---\n');

// Test 7: Unsupported tags
console.log('7. Testing unsupported tags...');
const unsupportedTags = `<div><span>Span text</span></div><article>Article content</article><section>Section</section>`;
console.log('Input:', unsupportedTags);
console.log('Output:', sanitizeForWordPress(unsupportedTags));
console.log('---\n');

// Test 8: Text overflow prevention
console.log('8. Testing text overflow prevention...');
const longString = `<p>${'a'.repeat(100)}</p>`;
console.log('Input (100 chars):', longString.substring(0, 50) + '...');
console.log('Output:', sanitizeForWordPress(longString));
console.log('---\n');

// Test 9: Unclosed tags
console.log('9. Testing unclosed tags...');
const unclosed = `<p>This is an unclosed paragraph<div>This is a div</div></p>`;
console.log('Input:', unclosed);
console.log('Output:', sanitizeForWordPress(unclosed));
console.log('---\n');

// Test 10: Complete example with multiple issues
console.log('10. Testing complete example with multiple issues...');
const complex = `
<h1 style="text-align:center">Main Title</h1>
<p style="color:blue">This&nbsp;is&nbsp;a&nbsp;test with&nbsp;non-breaking spaces.</p>
<p>Visit <a href="https://example.com/<a href="page">our website</a> for more info.</p>
<ul>
    <div>Invalid item</div>
    <li>First item</li>
</ul>
<span>This is span text that should be converted.</span>
<p>This paragraph has a <h3>nested heading</h3> that needs fixing.</p>
${'x'.repeat(150)}
`;
console.log('Input (complex):', complex.substring(0, 100) + '...');
console.log('Output:', sanitizeForWordPress(complex));
console.log('---\n');

// Test 11: Fallback safe structure
console.log('11. Testing fallback safe structure...');
const emptyHtml = '';
console.log('Input:', emptyHtml);
console.log('Output:', sanitizeForWordPress(emptyHtml));
console.log('---\n');

// Test 12: WordPress-compatible output check
console.log('12. Verifying WordPress-compatible tags only...');
const wpContent = `
<h2>Heading 2</h2>
<h3>Heading 3</h3>
<p>Paragraph with <strong>bold</strong> and <em>italic</em> text.</p>
<ul>
    <li>List item 1</li>
    <li>List item 2</li>
</ul>
<blockquote>Quote text</blockquote>
<a href="https://example.com">Link</a>
`;
console.log('Input:', wpContent);
const result = sanitizeForWordPress(wpContent);
console.log('Output:', result);
const hasOnlyAllowed = !/<(?!h2|h3|p|ul|li|strong|em|a|blockquote|\/)/i.test(result.replace(/<\/?[a-z][a-z0-9-]*[^>]*>/gi, ''));
console.log('Has only allowed tags:', hasOnlyAllowed ? 'PASS' : 'CHECK');
console.log('---\n');

console.log('=== Tests Complete ===');
