/* eslint-disable no-console */
import path from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { globIterate } from 'glob';
import t from 'chalk-template';
import { createSlugger, parseMarkdownHeadingId } from '@docusaurus/utils';
import { createProcessor } from '@mdx-js/mdx';
import { toString } from 'mdast-util-to-string';
import { CONTINUE, SKIP, visit } from 'unist-util-visit';
import remarkDirective from 'remark-directive';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkIns from 'remark-ins';
import { remarkDefinitionList } from 'remark-definition-list';
import { remarkExtendedTable } from 'remark-extended-table';

const parser = createProcessor({
    remarkPlugins: [
        remarkFrontmatter,
        remarkDirective,
        remarkGfm,
        remarkIns,
        remarkMath,
        remarkExtendedTable,
        remarkDefinitionList,
    ],
});

/** @import { Nodes } from 'mdast' */

const cjk = /[\p{Script=Han}\u{3040}-\u{30FF}]/u;
const latin = /[a-zA-Z0-9]/;
/** @type {Record<string, string>} */
const punctuation = { '.': '。', ',': '，', ';': '；', ':': '：', '?': '？', '!': '！' };

/**
 * 按层配对括号，避免把内层的全角右括号用作外层的结束符。
 * @param {string} text 正文
 * @returns {string} 配对后的正文
 */
function formatParentheses(text) {
    if (!text.includes('(')) return text;
    const chars = [...text];
    /** @type {{start: number, comma: boolean}[]} */
    const stack = [];
    for (const [i, char] of chars.entries()) {
        if (char === '\r' || char === '\n') stack.length = 0;
        else if (char === '(' || char === '（') stack.push({ start: i, comma: false });
        else if (char === ',') {
            const current = stack.at(-1);
            if (current) current.comma = true;
        }
        if (char !== ')' && char !== '）') continue;
        const open = stack.pop();
        if (!open || chars[open.start] !== '(' || i === open.start + 1) continue;
        // 保留文件名、(x) 模式按钮和坐标对。英文名称后的缩写除外。
        if (chars[i + 1] === '.' && /\w/.test(chars[i + 2] ?? '')) continue;
        if (i === open.start + 2 && chars[i - 1] === 'x') continue;
        let before = open.start - 1;
        while (chars[before] === ' ') before--;
        if (/\p{Script=Han}/u.test(chars[before] ?? '')) {
            if (open.comma && !/^[^,]+, [A-Z][A-Z-]+ *$/.test(chars.slice(open.start + 1, i).join(''))) continue;
        } else if (char !== ')' || !/^[\p{Script=Han}，。；：、？！]+$/u.test(chars.slice(open.start + 1, i).join('')))
            continue;
        chars[open.start] = '（';
        chars[i] = '）';
    }
    return chars.join('');
}

/**
 * 路径允许包含空格和中英文混排，保留到下一个明确的标点或换行。
 * @param {string} text 原文
 * @returns {string} 排版后的正文
 */
function formatText(text) {
    // GFM 没有识别的地址仍是正文。给 www. 补空格可能意外创建包含后续标点的链接。
    if (/www\.|https?:\/\//i.test(text)) return text;
    const paths =
        /(?:\b[A-Za-z]:[\\/]|\\\\[^\s\\]+\\|(?<![\w.])(?:\.\.?[\\/]|~\/)|(?<=^|[\s，。；：、？！“‘（"'(:])\/(?=\S)(?!\d+(?:\s|$)))[^，。；：、？！“”‘’《》「」\r\n]*/gu;
    let result = '';
    let offset = 0;
    for (const match of text.matchAll(paths)) {
        const before = formatProse(text.slice(offset, match.index));
        result += before;
        if (needsSpace(before.at(-1) ?? '', match[0][0])) result += ' ';
        result += match[0];
        offset = match.index + match[0].length;
    }
    return result + formatProse(text.slice(offset));
}

/**
 * 只处理正文。保留转义、扩展名、行首缩进和行尾换行标记。
 * @param {string} text 原文
 * @returns {string} 排版后的正文
 */
function formatProse(text) {
    return formatParentheses(
        text
            .replaceAll(/[０-９]/g, (digit) => digit.normalize('NFKC'))
            .replaceAll(
                /(?<![\w.])(\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?) +(?=[%°℃]|(?:[kMGT]?(?:bps|B)|[ckmMGTuµμ]?(?:Hz|Wh|VA|[Vv]ar|[WVAHFmsΩ]|Pa)|mol|min|[Kh])(?!\w))/g,
                '$1',
            )
            .replaceAll(/(?<=[\p{Script=Han}\u{3040}-\u{30FF}])\.{3,}/gu, '…')
            .replaceAll(/(?<=[\p{Script=Han}\u{3040}-\u{30FF}])(?:[,;:?!]|\.(?=\s|$))/gu, (mark) => punctuation[mark])
            // 字符引用的分号属于 MDX 语法。
            .replaceAll(
                /&(?:[A-Za-z][A-Za-z0-9]*|#\d+|#[xX][\dA-Fa-f]+);|(?<=[A-Za-z0-9]|[A-Za-z]\.)[,;:!?](?= *\p{Script=Han})/gu,
                (mark) => punctuation[mark] ?? mark,
            )
            .replaceAll(/(?<=\p{Script=Han} *[A-Za-z0-9]+) *[:;?!](?=$|\r?\n)/gu, (mark) => punctuation[mark.trim()]),
    )
        .replaceAll(/(?<=\p{Script=Han}) *(?=\((?:x|[\w.]+, *[\w.]+)\))|(?<=[\w.]\)) *(?=\p{Script=Han})/gu, ' ')
        .replaceAll(/(?<!\s) +(?=[。，；：、？！“”‘’（）《》「」])|(?<=[。，；：、？！“”‘’（）《》「」]) +(?!\s)/g, '')
        .replaceAll(/([。，；：、？！])\1+/g, '$1')
        .replaceAll(
            /(?<=[\p{Script=Han}\u{3040}-\u{30FF}]) *(?=[A-Za-z0-9])|(?<=[A-Za-z0-9%°℃Ω²³]) *(?=[\p{Script=Han}\u{3040}-\u{30FF}])/gu,
            ' ',
        );
}

/**
 * 公式、代码、链接、按键与相邻文字分隔。强调标记本身不影响中英文边界。
 * @param {string} left 左侧字符
 * @param {string} right 右侧字符
 * @returns {boolean} 是否需要在两个节点之间补空格
 */
function needsSpace(left, right) {
    if (left === 'inline') return right === 'inline' || cjk.test(right) || latin.test(right);
    if (right === 'inline') return cjk.test(left) || latin.test(left);
    return (cjk.test(left) && latin.test(right)) || (latin.test(left) && cjk.test(right));
}

/**
 * 判断按键标签
 * @param {Nodes | undefined} node 节点
 * @returns {boolean} 是否为按键
 */
function isKey(node) {
    return node?.type === 'mdxJsxTextElement' && node.name === 'kbd';
}

/**
 * Docusaurus 会将无标签和属性的行内指令还原为文本，如 “Q1:如何使用API?”。
 * 合并相连的文本，避免冒号阻断中英文和标点规则。
 * @param {Nodes[]} children 原始子节点
 * @returns {Nodes[]} 带有原文位置的子节点
 */
function mergeText(children) {
    /** @type {Nodes[]} */
    const nodes = [];
    for (const child of children) {
        const { position } = child;
        if (!position) continue;
        const plain =
            child.type === 'textDirective' && !child.children.length && !Object.keys(child.attributes ?? {}).length;
        if (plain || child.type === 'text') {
            const prev = nodes.at(-1);
            if (prev?.type === 'text' && prev.position && prev.position.end.offset === position.start.offset) {
                prev.position.end = position.end;
            } else {
                nodes.push({ type: 'text', value: '', position: { ...position } });
            }
        } else {
            nodes.push(child);
        }
    }
    return nodes;
}

/**
 * 为加粗标记和链接补上外侧的空格，不在标记内部插空格。
 * @param {string} text 原文
 * @param {number} index 标记起点
 * @param {number} length 标记长度
 * @param {string} replacement 修正后的标记
 * @returns {string} 带间距的标记
 */
function spaceAround(text, index, length, replacement) {
    const before = needsSpace(text[index - 1] ?? '', 'inline') ? ' ' : '';
    const after = needsSpace('inline', text[index + length] ?? '') ? ' ' : '';
    return before + replacement + after;
}

/**
 * 修复没有被 Markdown 解析为加粗的成对星号。
 * @param {string} text 正文
 * @returns {string} 带间距的正文
 */
function fixStrong(text) {
    return text.replaceAll(
        /(?<![\\*])\*\* *([^*\r\n]+?) *\*\*(?!\*)/g,
        (match, /** @type {string} */ content, /** @type {number} */ index) => {
            if (!/\p{Script=Han}|^(?:__\w+|[$#])$/u.test(content)) return match;
            return spaceAround(text, index, match.length, '**' + content + '**');
        },
    );
}

/**
 * 按 Docusaurus 的顺序为排版后的标题分配 ID。显式 ID 不占用自动编号。
 * @param {import('mdast').Root} tree 排版后的文档
 * @param {boolean} removeContentTitle 博客在分配 ID 前移除正文标题
 * @returns {Map<string, string>} 可唯一定位的简单标题及其 ID
 */
function headingIds(tree, removeContentTitle = false) {
    const slugger = createSlugger();
    let pendingTitle = removeContentTitle;
    const ids = new Set();
    const ambiguous = new Set();
    /** @type {Map<string, string>} */
    const titles = new Map();
    visit(tree, (node) => {
        // contentTitle 只考察文档中最先出现的标题或分隔线。
        if (pendingTitle && (node.type === 'heading' || node.type === 'thematicBreak')) {
            pendingTitle = false;
            if (node.type === 'heading' && node.depth === 1) return SKIP;
        }
        if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
            for (const attr of node.attributes) {
                if (attr.type !== 'mdxJsxAttribute' || attr.name !== 'id') continue;
                if (typeof attr.value === 'string') {
                    ambiguous.add(attr.value);
                } else {
                    const statement = attr.value?.data?.estree?.body[0];
                    const value = statement?.type === 'ExpressionStatement' ? statement.expression : undefined;
                    if (value?.type === 'Literal' && typeof value.value === 'string') ambiguous.add(value.value);
                }
            }
        }
        if (node.type !== 'heading') return CONTINUE;
        const title = toString(node);
        const last = node.children.at(-1);
        const expression = last?.type === 'mdxTextExpression' ? last.data?.estree : undefined;
        const comment =
            expression?.body.length === 0 && expression.comments?.length === 1
                ? expression.comments[0].value.trim().split(' ', 1)[0]
                : '';
        const explicit = comment.startsWith('#') ? comment.slice(1) : parseMarkdownHeadingId(title).id;
        const id = explicit || slugger.slug(title);
        if (ids.has(id)) ambiguous.add(id);
        ids.add(id);
        // 保留下来的一级标题参与编号，但主题不会把它的 ID 输出到页面中。
        if (!explicit && node.depth > 1 && node.children.length === 1 && last?.type === 'text') {
            titles.set(title, titles.has(title) ? '' : id);
        }
        return CONTINUE;
    });
    for (const [title, id] of titles) {
        if (!id || ambiguous.has(id)) titles.delete(title);
    }
    return titles;
}

/**
 * 目标空格未转义的页内链接会被解析为纯文本。仅在能匹配唯一的简单标题时修正。
 * @param {Map<string, string>} titles 排版后的标题和锚点
 * @param {string} text 可能含有页内链接的正文
 * @returns {string} 修正后的正文
 */
function fixFragment(titles, text) {
    return text.replaceAll(
        /(?<![\\!])\[([^\][\r\n]+)\]\(#([\p{Script=Han}A-Za-z0-9 ]+)\)/gu,
        (match, /** @type {string} */ label, /** @type {string} */ title, /** @type {number} */ index) => {
            if (!title.includes(' ')) return match;
            const id = titles.get(formatText(title));
            if (!id) return match;
            const link = '[' + formatText(label) + '](#' + id + ')';
            return spaceAround(text, index, match.length, link);
        },
    );
}

/**
 * 处理横跨多个行内节点的标点、强调和组合键。
 * @param {string} source 原文
 * @param {Nodes} parent 父节点
 * @param {{node: Nodes, text: string, first: string, last: string}[]} parts 子节点及其格式化结果
 */
function formatSiblings(source, parent, parts) {
    /** @type {{part: typeof parts[number], index: number, convert: boolean}[]} */
    const stack = [];
    const paired = new Set();
    for (const [i, part] of parts.entries()) {
        const left = parts[i - 1];
        const right = parts[i + 1];
        // 全角括号、标点也可能被 GFM 纳入裸链接的地址，保留其原有分隔。
        if (part.node.type === 'link' && !part.text.startsWith('[')) {
            stack.length = 0;
            const pos = part.node.position;
            if (left && pos?.start.offset && source[pos.start.offset - 1] === ' ' && !left.text.endsWith(' '))
                left.text += ' ';
            // 裸链接后的加粗标记一旦去掉内部空格，GFM 可能把整段文字并入地址。
            if (
                right &&
                pos?.end.offset &&
                !right.text.startsWith(' ') &&
                (source[pos.end.offset] === ' ' || right.text.startsWith('**'))
            ) {
                right.text = ' ' + right.text;
                right.first = ' ';
            }
        }
        if (
            part.first === 'inline' &&
            left?.node.type === 'text' &&
            right?.node.type === 'text' &&
            left.text.endsWith('**')
        ) {
            if (isKey(part.node)) right.text = right.text.replace(/^ *\+ *([A-Z])\*\*/, ' <kbd>$1</kbd>**');
            if (right.text.startsWith('**') || right.text.startsWith(' <kbd>')) {
                left.text = left.text.replace(/(?<=[\p{Script=Han}a-zA-Z0-9])\*\*$/u, ' **');
                right.text = right.text.replace(/\*\*(?=[\p{Script=Han}a-zA-Z0-9])/u, '** ');
            }
        }
        if (part.node.type !== 'text') continue;
        // 跨按键、公式等行内节点的括号也按层配对。替换等长字符后再统一清理空格。
        for (const { 0: mark, index } of part.text.matchAll(/[()（）,\r\n]/g)) {
            if (mark === '(' || mark === '（') {
                const convert = mark === '(' && /\p{Script=Han} *$/u.test(part.text.slice(0, index));
                stack.push({ part, index, convert });
            } else if (mark === ',') {
                const open = stack.at(-1);
                if (open?.part === part) open.convert = false;
            } else if (mark === ')' || mark === '）') {
                const open = stack.pop();
                if (!open?.convert || open.part === part) continue;
                open.part.text = open.part.text.slice(0, open.index) + '（' + open.part.text.slice(open.index + 1);
                part.text = part.text.slice(0, index) + '）' + part.text.slice(index + 1);
                paired.add(open.part).add(part);
            } else stack.length = 0;
        }
        if (left?.node.type === 'strong' && right?.node.type === 'strong' && /^ *- *$/.test(part.text)) {
            part.text = ' - ';
            left.first = right.last = 'inline';
        }
        if (isKey(left?.node) && isKey(right?.node) && /^ *[+＋]? *$/.test(part.text)) {
            part.text = ' ';
        }
        if (!right && parent.type === 'strong' && isKey(left?.node)) {
            part.text = part.text.replace(/^ *\+ *([A-Z])$/, ' <kbd>$1</kbd>');
        }
    }
    for (const part of paired) part.text = part.text.replaceAll(/ *([（）]) */g, '$1');
}

/**
 * 按照知识库的 MDX 语法格式化 Markdown。
 * @param {string} source 原文
 * @param {{formatColumn?: (index: number, count: number) => boolean, removeContentTitle?: boolean}} options 表格列筛选和博客标题处理选项
 * @returns {string} 排版后的文档
 */
export function formatFile(source, options = {}) {
    // MDX 解析器计算位置时会跳过 BOM。
    if (source.startsWith('\u{FEFF}')) return '\u{FEFF}' + formatFile(source.slice(1), options);
    const tree = parser.parse(source);
    /** @type {{start: number, end: number}[]} */
    const fragments = [];
    /**
     * 按节点的原文位置拼接，只改动可见文字和行内节点之间的间距。
     * @param {Nodes} node 节点
     * @param {boolean} skipFragments 避免改变标题锚点或在已有链接内嵌套新链接
     * @returns {{text: string, first: string, last: string}}
     */
    function format(node, skipFragments = false) {
        const start = node.position?.start.offset ?? 0;
        const end = node.position?.end.offset ?? source.length;
        let text = source.slice(start, end);
        let first = '';
        let last = '';
        const jsx = node.type === 'mdxJsxTextElement' || node.type === 'mdxJsxFlowElement' ? node.name : undefined;
        const inline =
            ['inlineCode', 'inlineMath', 'link', 'linkReference', 'image', 'imageReference'].includes(node.type) ||
            (node.type === 'mdxJsxTextElement' && ['kbd', 'a', 'code', 'img'].includes(jsx ?? ''));

        if (node.type === 'text') {
            if (!text.includes('](')) {
                const prose = formatText(text);
                text = fixStrong(prose);
                // 修复后的加粗内容会成为独立节点，按其可见字符与相邻节点留白。
                if (text !== prose) {
                    if (text.startsWith('**')) first = text.at(2) ?? '';
                    if (text.endsWith('**')) last = text.at(-3) ?? '';
                }
            } else if (!skipFragments && text.includes('](#')) fragments.push({ start, end });
            first ||= text.at(0) ?? '';
            last ||= text.at(-1) ?? '';
        } else if (node.type === 'image' || (node.type === 'imageReference' && node.referenceType === 'full')) {
            // 图片说明也会作为题注显示，复杂的嵌套或转义内容保留原样。
            if (node.alt && text.startsWith('![' + node.alt + ']') && !/[$\u{60}\\[\]]/u.test(node.alt)) {
                // rehype/figure 要求题注与尺寸标记之间有空格，保留整个尺寸后缀。
                const size = /\s+=(?:\d*\.?\d+)?x(?:\d*\.?\d+)?$/.exec(node.alt);
                const caption = node.alt.slice(0, size?.index);
                text = '![' + formatText(caption) + text.slice(2 + caption.length);
            }
        } else if (isKey(node)) {
            if ('children' in node && node.children.length === 1 && node.children.at(0)?.type === 'text') {
                text = text.replace(/^<kbd> *([^<\r\n]+?) *<\/kbd>$/, (_, /** @type {string} */ key) => {
                    const keys = key.replaceAll(
                        /\b(Ctrl|Alt|Shift|Meta) *\+ *(?=[\w\p{Script=Han}])/giu,
                        '$1</kbd> <kbd>',
                    );
                    return '<kbd>' + keys + '</kbd>';
                });
            }
        } else if (
            jsx !== 'code' &&
            jsx !== 'pre' &&
            'children' in node &&
            (node.type !== 'link' || text.startsWith('[')) &&
            (node.type !== 'linkReference' || node.referenceType === 'full')
        ) {
            const { formatColumn } = options;
            const children =
                formatColumn && node.type === 'tableRow'
                    ? node.children.filter((_, index) => formatColumn(index, node.children.length))
                    : node.children;
            const skipChildFragments =
                skipFragments || ['heading', 'link', 'linkReference'].includes(node.type) || jsx === 'a';
            const parts = mergeText(children).map((child) => ({
                node: child,
                ...format(child, skipChildFragments),
            }));
            formatSiblings(source, node, parts);
            let offset = start;
            text = '';
            for (const [i, part] of parts.entries()) {
                const { position } = part.node;
                const from = position?.start.offset;
                const to = position?.end.offset;
                if (from == null || to == null) continue;
                // GFM 脚注中的列表项有时会把下一项的序号包含在末尾。
                if (from < offset) text = text.slice(0, from - offset);
                else text += source.slice(offset, from);
                if (offset === from && i && needsSpace(parts[i - 1].last, part.first)) text += ' ';
                text += part.text;
                offset = to;
            }
            text += source.slice(offset, end);
            if (jsx === 'strong' || jsx === 'b' || ['strong', 'emphasis', 'delete'].includes(node.type)) {
                first = parts[0]?.first ?? '';
                last = parts.at(-1)?.last ?? '';
            }
        }
        if (inline) first = last = 'inline';
        return { text, first, last };
    }
    const formatted = format(tree).text;
    // 仅对含候选链接的文档重新解析，确保锚点对应排版后实际生成的标题。
    if (!fragments.length) return formatted;
    const titles = headingIds(parser.parse(formatted), options.removeContentTitle);
    let fixed = source;
    for (const { start, end } of fragments.reverse()) {
        const text = source.slice(start, end);
        const replacement = fixFragment(titles, text);
        if (replacement !== text) fixed = fixed.slice(0, start) + replacement + fixed.slice(end);
    }
    // 新识别的链接与相邻文字按正常行内节点处理。
    return fixed === source ? formatted : formatFile(fixed, options);
}

if (import.meta.main) {
    const args = process.argv.slice(2);
    const literal = args[0] === '--files';
    const ignore = ['**/node_modules/**', 'build/**', 'deb/**', '**/dist/**'];
    // lint-staged 已选好文件，不能把路径中的方括号等字符再次当作 glob。
    const files = literal
        ? args.slice(1)
        : globIterate(args.length ? args.map((p) => p.replaceAll('\\', '/')) : '**/*.md', { ignore });
    for await (const file of files) {
        const relative = path.relative(process.cwd(), file);
        if (literal && ignore.some((pattern) => path.matchesGlob(relative, pattern))) continue;
        process.stdout.write(t`Formatting {underline ${relative}} `);
        const data = await readFile(file, 'utf8');
        // 排版指北包含刻意保留的错误示例。
        if (data.includes('DO NOT EDIT') || relative === path.normalize('docs/meta/10-edit-help/40-copywriting.md')) {
            console.log(t`{yellow Skipped}`);
            continue;
        }
        const formatted = formatFile(data, { removeContentTitle: relative.startsWith('blog' + path.sep) });
        if (data !== formatted) {
            await writeFile(file, formatted, 'utf8');
            console.log(t`{green Done}`);
        } else {
            console.log(t`{gray Unchanged}`);
        }
    }
}
