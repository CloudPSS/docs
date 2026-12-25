import { useHistory } from '@docusaurus/router';
import { useBaseUrlUtils } from '@docusaurus/useBaseUrl';
import React, { useRef, useEffect, useState } from 'react';
import type { Chat } from '../../js/chat';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import IconChat from './icon.svg';
import styles from './chat.module.css';

/** 聊天窗口请求打开的链接。 */
type OpenLinkEvent = CustomEvent<{ data: string }>;

declare module 'react' {
    namespace JSX {
        /** @inheritdoc */
        interface IntrinsicElements {
            /** 自定义聊天组件 */
            'cwe-chat': React.DetailedHTMLProps<React.HTMLAttributes<Chat>, Chat> &
                Pick<Chat, 'src'> & {
                    /** 对应自定义元素的 openLink 事件，事件名区分大小写。 */
                    onopenLink?: (event: OpenLinkEvent) => void;
                };
        }
    }
}

const ChatComponent = (): React.JSX.Element => {
    const history = useHistory();
    const { withBaseUrl } = useBaseUrlUtils();
    const {
        siteConfig: { customFields, url: siteUrl, baseUrl },
    } = useDocusaurusContext();
    const [isChatEnabled, setIsChatEnabled] = useState<boolean>(false);
    const homeUrl = (customFields?.['HOME_URL'] as string) ?? '/';
    useEffect(() => {
        const checkChatEnabled = async () => {
            if (localStorage.getItem('DISABLE_CHAT')) {
                setIsChatEnabled(false);
                return;
            }
            try {
                const response = await fetch(`${homeUrl}api/chat/enabled`);
                if (response.status === 404) {
                    setIsChatEnabled(false);
                } else {
                    setIsChatEnabled(true);
                }
            } catch (error) {
                // eslint-disable-next-line no-console
                console.error('Failed to check chat enabled status:', error);
                setIsChatEnabled(false);
            }
        };

        void checkChatEnabled();
    }, [homeUrl]);

    const chatRef = useRef<Chat>(null);

    if (!isChatEnabled) {
        return <></>;
    }

    const handleOpenLink = (event: OpenLinkEvent) => {
        const data = event.detail?.data;
        const { location } = globalThis;
        if (typeof data !== 'string' || !data.trim()) {
            event.preventDefault();
            return;
        }
        let url: URL;
        try {
            url = new URL(data, location.href);
        } catch {
            event.preventDefault();
            return;
        }
        const isLocal = url.origin === location.origin && (url.pathname.startsWith(baseUrl) || url.pathname === baseUrl.slice(0, -1));
        if (!isLocal && url.origin !== siteUrl) return;

        event.preventDefault();
        history.push(withBaseUrl(url.pathname) + url.search + url.hash);
    };

    const handleButtonClick = () => {
        const chatElement = chatRef.current;
        if (chatElement) {
            chatElement.toggle();
        }
    };

    return (
        <>
            <cwe-chat ref={chatRef} src={`${homeUrl}chat`} className={styles['view']} onopenLink={handleOpenLink} />
            <button onClick={handleButtonClick} className={`cwe-chat-button ${styles['button']}`}>
                <IconChat />
            </button>
        </>
    );
};

export { ChatComponent };
