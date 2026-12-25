import React from 'react';
import { useColorMode } from '@docusaurus/theme-common';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Mermaid from '@theme-original/Mermaid';
import type { Props } from '@theme/Mermaid';

/** 切换主题时重新挂载，避免 Mermaid 重绘时移除同 ID 的 SVG 后 React 跳过相同内容的更新。 */
export default function MermaidWrapper(props: Props): React.JSX.Element | null {
    const { colorMode } = useColorMode();
    const isBrowser = useIsBrowser();
    return isBrowser ? <Mermaid key={colorMode} {...props} /> : null;
}
