const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const SITE = 'https://itsmebillah.github.io';

const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const locsOf = file => [...read(file).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());

const banglaPosts = fs.readdirSync(path.join(root, 'bangla', 'posts'))
    .filter(name => name.endsWith('.html'))
    .sort();
const blogArticles = fs.readdirSync(path.join(root, 'blog'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .filter(name => fs.existsSync(path.join(root, 'blog', name, 'index.html')))
    .sort();

test('every Bangla post is listed in both sitemaps', () => {
    const rootLocs = new Set(locsOf('sitemap.xml'));
    const banglaLocs = new Set(locsOf('bangla/sitemap.xml'));
    for (const post of banglaPosts) {
        const url = `${SITE}/bangla/posts/${post}`;
        assert.ok(banglaLocs.has(url), `bangla/sitemap.xml is missing ${url}`);
        assert.ok(rootLocs.has(url), `sitemap.xml is missing ${url}`);
    }
});

test('every blog article is listed in the root sitemap', () => {
    const rootLocs = new Set(locsOf('sitemap.xml'));
    for (const slug of blogArticles) {
        const url = `${SITE}/blog/${slug}/`;
        assert.ok(rootLocs.has(url), `sitemap.xml is missing ${url}`);
    }
});

test('sitemaps have no duplicate or dead URLs', () => {
    for (const file of ['sitemap.xml', 'bangla/sitemap.xml']) {
        const locs = locsOf(file);
        assert.equal(new Set(locs).size, locs.length, `${file} contains duplicate <loc> entries`);
        for (const loc of locs) {
            assert.ok(loc.startsWith(`${SITE}/`), `${file} lists a foreign URL: ${loc}`);
            const relative = loc.slice(SITE.length + 1);
            const target = relative === '' || relative.endsWith('/')
                ? path.join(root, relative, 'index.html')
                : path.join(root, relative);
            assert.ok(fs.existsSync(target), `${file} lists a URL with no file behind it: ${loc}`);
        }
    }
});

test('every Bangla post is linked from the Bangla index', () => {
    const index = read('bangla/index.html');
    for (const post of banglaPosts) {
        assert.ok(index.includes(`posts/${post}`), `bangla/index.html does not link posts/${post}`);
    }
});
