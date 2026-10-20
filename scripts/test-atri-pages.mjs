import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(root, path), 'utf8');
const built = process.env.ATRI_TEST_BUILT === '1' || process.argv.includes('--built');

for (const page of ['index', 'privacy']) {
  test(`atri/${page}: independent route exists`, () => {
    assert.ok(existsSync(resolve(root, `src/pages/atri/${page}.astro`)), 'missing app information page');
    assert.ok(!existsSync(resolve(root, `src/content/articles/atri-${page}.md`)), 'must not create a blog article');
  });
}

test('privacy policy discloses actual processing, retention and deletion', () => {
  const text = read('src/pages/atri/privacy.astro');
  for (const phrase of ['Google 日历', 'Gmail', '云端硬盘', '通讯录', '模型服务', '本机', '保留', '删除', '撤销', '通用', 'Limited Use', 'YouTube']) {
    assert.ok(text.includes(phrase), `missing privacy disclosure: ${phrase}`);
  }
  assert.ok(!text.includes('所有数据均不会离开本机'), 'must not promise offline-only processing');
});

test('app layout preserves repository base paths and existing global layout', () => {
  const text = read('src/layouts/AtriInfoLayout.astro');
  assert.ok(text.includes('BaseLayout'));
  assert.ok(text.includes('import.meta.env.BASE_URL'));
  assert.ok(text.includes('atri/privacy/'));
  assert.ok(!text.includes('giscus.app/client.js'), 'legal pages must not embed comments');
});

if (built) {
  test('built pages and internal links work under configured base', () => {
    const base = process.env.EXPECT_BASE || '/New-Blog/';
    const home = read('dist/atri/index.html');
    const privacy = read('dist/atri/privacy/index.html');
    assert.ok(home.includes(`href="${base}atri/privacy/"`));
    assert.ok(privacy.includes(`href="${base}atri/"`));
    for (const html of [home, privacy]) {
      assert.ok(/<h1\b/.test(html));
      assert.ok(html.includes('lang="zh-CN"'));
      assert.ok(!/<script\b[^>]*\bsrc=["'][^"']*giscus\.app\/client\.js/.test(html), 'must not load a comments script');
      assert.ok(!/AIza[0-9A-Za-z_-]{30,}|ghp_[0-9A-Za-z]{20,}|BEGIN PRIVATE KEY|"refresh_token"\s*:/.test(html), 'credential-shaped material in output');
    }
    const search = JSON.parse(read('dist/search-index.json'));
    assert.ok(!search.some(row => /\/atri\//.test(row.url)), 'app pages must stay out of article search');
    assert.ok(!/href="[^"#]*\/atri\//.test(read('dist/index.html')), 'do not add the app to blog homepage/navigation');
  });
}
