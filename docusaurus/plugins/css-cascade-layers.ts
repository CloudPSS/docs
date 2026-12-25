import cascadeLayers from '@csstools/postcss-cascade-layers';
import type { Plugin } from '@docusaurus/types';
import postcss from 'postcss';
import { DEV } from '../utils';

/** 旧浏览器需要在主题和站点样式合并后统一转换 `@layer`，逐文件转换会打乱优先级。 */
export default function cssCascadeLayers(): Plugin {
    const name = 'cloudpss-css-cascade-layers';
    return {
        name,
        configurePostCss(options) {
            for (const plugin of options.plugins) {
                if (!Array.isArray(plugin)) continue;
                const [loader, config] = plugin as unknown[];
                if (typeof loader === 'string' && loader.includes('postcss-preset-env')) {
                    plugin[1] = { ...(config as object), features: { 'cascade-layers': false } };
                }
            }
            return options;
        },
        configureWebpack(_, isServer) {
            if (isServer || DEV) return;
            const processor = postcss([cascadeLayers()]);
            return {
                plugins: [
                    (compiler) => {
                        const { Compilation, sources } = compiler.webpack;
                        compiler.hooks.thisCompilation.tap(name, (compilation) => {
                            const stage = Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_COMPATIBILITY;
                            compilation.hooks.processAssets.tapPromise({ name, stage }, async (assets) => {
                                for (const file of Object.keys(assets)) {
                                    if (!file.endsWith('.css')) continue;
                                    const result = await processor.process(assets[file]!.source(), { from: file });
                                    compilation.updateAsset(file, new sources.RawSource(result.css));
                                }
                            });
                        });
                    },
                ],
            };
        },
    };
}
