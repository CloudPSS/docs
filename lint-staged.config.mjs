import config from '@cloudpss/lint-staged-config';

const { '*': lint, ...rest } = config;

export default /** @type {import('@cloudpss/lint-staged-config').Configuration} */ ({
  ...rest,
  // 部分 Markdown 文件也由 Prettier 处理，按顺序执行以免同时写入。
  '!(*.md)': lint,
  '*.md': [lint, 'node ./tools/pangu.js --files'],
  '*.zip': 'node ./tools/optimize-zip.js',
  '*.{png,jpg,jpeg,gif}': 'node ./tools/convert-webp.js',
});
