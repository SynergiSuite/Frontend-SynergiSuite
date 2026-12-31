const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('@svgr/core');
const { optimize } = require('svgo');

// Security overrides cross parser major versions: preserve the actual SVG workflow.
test('patched SVG parsers still convert every existing SVG asset to a React component', async () => {
  const root = path.resolve(__dirname, '..');
  const files = ['src/assets', 'public'].flatMap(directory =>
    fs.readdirSync(path.join(root, directory))
      .filter(name => name.endsWith('.svg'))
      .map(name => path.join(root, directory, name)),
  );
  assert.ok(files.length > 0);
  for (const filePath of files) {
    const result = await transform(fs.readFileSync(filePath, 'utf8'), {
      plugins: ['@svgr/plugin-svgo', '@svgr/plugin-jsx'],
    }, { componentName: 'SvgAsset', filePath });
    assert.match(result, /export default SvgAsset/, filePath);
    assert.match(result, /<svg\b/, filePath);
  }
});

test('patched selector parsing preserves SVG class and attribute styling', () => {
  const result = optimize('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><style>.icon > rect {fill: red} rect[width] {stroke: blue}</style><g class="icon"><rect width="20" height="20"/></g></svg>');
  assert.match(result.data, /(?:fill="|fill:)(?:red|#f00)(?:"|;)/);
  assert.match(result.data, /(?:stroke="|stroke:)(?:blue|#00f)(?:"|;)/);
});
