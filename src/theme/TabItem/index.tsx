import React from 'react';
import TabItem from '@theme-original/TabItem';
import type { Props } from '@theme/TabItem';

/** 打印时为每个面板补上标题，面板的显示和懒加载由主题控制。 */
export default function TabItemWrapper(props: Props): React.JSX.Element {
    return (
        <TabItem {...props}>
            <div className="tabs__print-label">{props.label ?? props.value}</div>
            {props.children}
        </TabItem>
    );
}
