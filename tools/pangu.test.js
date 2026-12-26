import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { formatFile } from './pangu.js';

/**
 * 检查排版结果以及相同内容再次运行时的稳定性。
 * @param {string} source 原文
 * @param {string} expected 期望结果
 * @param {{removeContentTitle?: boolean}} options 排版选项
 */
function check(source, expected = source, options = {}) {
    assert.equal(formatFile(source, options), expected);
    assert.equal(formatFile(expected, options), expected);
}

test('--files 只处理传入的字面路径，空列表不触发全量排版', async (t) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'pangu-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const script = path.join(import.meta.dirname, 'pangu.js');
    const selected = path.join(dir, '文档 [R]EADME.md');
    const other = path.join(dir, '文档 README.md');
    const ignored = path.join(dir, 'dist', 'index.md');
    await mkdir(path.dirname(ignored));
    for (const file of [selected, other, ignored]) await writeFile(file, '测试API。');
    execFileSync(process.execPath, [script, '--files'], { cwd: dir });
    assert.equal(await readFile(selected, 'utf8'), '测试API。');
    execFileSync(process.execPath, [script, '--files', selected, ignored], { cwd: dir });
    assert.equal(await readFile(selected, 'utf8'), '测试 API。');
    assert.equal(await readFile(other, 'utf8'), '测试API。');
    assert.equal(await readFile(ignored, 'utf8'), '测试API。');
});

test('中英文、数字、单位和中文标点', () => {
    check('用CloudPSS计算, 频率为50 Hz， 效率为９０ %以上.', '用 CloudPSS 计算，频率为 50Hz，效率为 90% 以上。');
    check('带宽10 Gbps和容量10 TB，温度20 °C。', '带宽 10Gbps 和容量 10TB，温度 20°C。');
    check('Q1:如何配置API? 选项 (默认值) ，，保存!', 'Q1：如何配置 API？选项（默认值），保存！');
    check('控件名.属性键值、清单.xlsx、output1 A 相、1.5kV 和 (1, 2)。');
    check(
        '综合能源系统 (Integrated Energy Systems, IES) 的矩阵形状为(T, d)。',
        '综合能源系统（Integrated Energy Systems, IES）的矩阵形状为 (T, d)。',
    );
});

test('嵌套括号一次配对，保留按钮、坐标和文件名', () => {
    check('模型 (元件 (电阻) 参数) 测试', '模型（元件（电阻）参数）测试');
    check('功能(默认值(可选))', '功能（默认值（可选））');
    check('参数(名称(值为 $x$))说明。', '参数（名称（值为 $x$））说明。');
    check('坐标点 ($x_1$,$y_1$)', '坐标点（$x_1$,$y_1$）');
    check('模型 (元件（电阻）参数) 测试', '模型（元件（电阻）参数）测试');
    check('选项 (模式 (x) 和坐标 (1, 2))', '选项（模式 (x) 和坐标 (1, 2)）');
    check('测试(一).xlsx 和 (x) 按钮。');
    check('标志位(0:不投入,1:投入)', '标志位（0：不投入，1：投入）');
});

test('保留正文中的路径和文件名，继续排版相邻文字', () => {
    check('请填入：D:\\数据1\\模型A.xlsx');
    check(
        '选择API文件 D:\\Program Files\\数据1\\模型A.xlsx，单击OK。',
        '选择 API 文件 D:\\Program Files\\数据1\\模型A.xlsx，单击 OK。',
    );
    check('保存到 C:/数据1/模型A.xlsx 或 \\\\server\\目录2\\模型B.xlsx。');
    check('路径为 ./数据1/模型A.xlsx、../模型B.xlsx 或 /opt/测试2/示例A.json。');
    check('保存到 ~/模型A.xlsx、/目录 1/模型B.xlsx 或 /模型C.xlsx。');
    check('使用TCP/IP通信。', '使用 TCP/IP 通信。');
    check('无/绕组1/绕组2', '无/绕组 1/绕组 2');
    check('1000 /1000 / 360 MVA', '1000 /1000 / 360MVA');
});

test('普通按钮、重点强调和多级按钮', () => {
    check(
        '保存到**协作项目**时，在**资源ID**中填入**项目ID**和**名称**。',
        '保存到**协作项目**时，在**资源 ID** 中填入**项目 ID** 和**名称**。',
    );
    check(
        '介绍**SimStudio工作台**-**实现标签页**-**拓扑编辑区**的功能。',
        '介绍 **SimStudio 工作台** - **实现标签页** - **拓扑编辑区** 的功能。',
    );
    check('重点突出某 **按钮** 时，按钮两侧应添加空格。');
    check('一种是 (x) 值输入模式，另一种是 f(x) 表达式输入模式。');
    check('点击右侧的(x)按钮。', '点击右侧的 (x) 按钮。');
    check('从**模型（元件库）**拖拽。', '从 **模型（元件库）** 拖拽。');
    check('可在** 变量** 和** 常量** 间选择。', '可在 **变量** 和 **常量** 间选择。');
    check('选择** 变量**[说明](./ab.md)进行配置', '选择 **变量** [说明](./ab.md) 进行配置');
});

test('公式和行内代码按整体留白，保留内容及全角标点', () => {
    check(
        '式中$\\Delta p$是压差（$\\mathrm{kPa}$），$x$、$y$分别对应`X`和`Y`。',
        '式中 $\\Delta p$ 是压差（$\\mathrm{kPa}$），$x$、$y$ 分别对应 `X` 和 `Y`。',
    );
    check('参数**电阻**`RDoff`与``x`中文``相邻。', '参数**电阻** `RDoff` 与 ``x`中文`` 相邻。');
    check('A$x$B`a.b`$y$。', 'A $x$ B `a.b` $y$。');
    check('按照 **`同名分组:子图高度`** 的格式填写（例如 `wr:1` 和 `wr:2`）。');
});

test('保留命名、十进制和十六进制字符引用的分号', () => {
    check('温度50&deg;以上，100&#37;有效，a&lt;阈值。', '温度 50&deg;以上，100&#37;有效，a&lt;阈值。');
    check('&#x25;有效，&#X25; 以上，用&nbsp;分隔。');
    check('说明API;请检查A; 下一项。', '说明 API；请检查 A；下一项。');
});

test('链接文字、嵌套目标、引用定义、脚注和图片尺寸', () => {
    check(
        '在**模型**[图纸A](./算例(一)稳定CSEE.pdf "文件名A")中',
        '在**模型** [图纸 A](./算例(一)稳定CSEE.pdf "文件名A") 中',
    );
    check(
        '参考[说明2][ID]并下载[^1]。\n\n[ID]: ./文件A.md\n[^1]: 注释',
        '参考 [说明 2][ID] 并下载[^1]。\n\n[ID]: ./文件A.md\n[^1]: 注释',
    );
    check(
        '参考**[文档](#标题123)**内容，见![图1 =x250](图1.png)。',
        '参考 **[文档](#标题123)** 内容，见 ![图 1 =x250](图1.png)。',
    );
    check('访问， https://example.net ，继续。');
    check('目前在公网平台 (www.cloudpss.net) 中。');
});

test('不把普通文字变成裸链接，也不让裸链接吸收修正后的加粗文字', () => {
    check('参考www.cloudpss.net ，继续。');
    check('参考WWW.cloudpss.net，继续。');
    check('访问 https://example.com** 参数**后。', '访问 https://example.com **参数** 后。');
    check('访问 https://example.com** （参数）**后。', '访问 https://example.com **（参数）** 后。');
    check('访问 www.cloudpss.net** 说明**。', '访问 www.cloudpss.net **说明**。');
    check('访问 https://example.com** 参数**`X`。', '访问 https://example.com **参数** `X`。');
    check('访问 https://example.net/模型1?值=2 ，继续。');
});

test('排版图片题注时保留尺寸标记及其前导空白', () => {
    check('![图1（CloudPSS） =850x](a.png "图1")', '![图 1（CloudPSS） =850x](a.png "图1")');
    check('![信号枢纽 (Hub) =x300](b.png)', '![信号枢纽（Hub） =x300](b.png)');
    check('![图A。  =10.5x20][id]\n\n[id]: ./c.png', '![图 A。  =10.5x20][id]\n\n[id]: ./c.png');
    check('![=100x100](d.png)');
    check('![表达式（左）=x300](e.png)');
});

test('仅修正与简单标题唯一对应的无效页内链接', () => {
    check(
        '参考[CPU Turbo](#CPU Turbo计算选项)一节。\n\n### CPU Turbo计算选项',
        '参考 [CPU Turbo](#cpu-turbo-计算选项) 一节。\n\n### CPU Turbo 计算选项',
    );
    check('参考 [CPU Turbo](#CPU Turbo计算选项)。');
    check('参考 [CPU Turbo](#CPU Turbo)。\n\n### CPU Turbo\n\n### CPU Turbo');
});

test('跳过普通链接、引用链接和 JSX 锚点内的页内链接修复', () => {
    const heading = '\n\n## CPU Turbo';
    check('[查看 [CPU](#CPU Turbo) 一节](/guide)' + heading);
    check('[点击[CPU Turbo](#CPU Turbo)][doc]\n\n[doc]: ./index.md' + heading);
    check('[**[CPU](#CPU Turbo)**](/guide)' + heading);
    check('<a href="/guide">[CPU](#CPU Turbo)</a>' + heading);
});

test('只有博客移除首个一级标题，先遇到分隔线或其他标题则保留', () => {
    const suffix = '# CPU Turbo!\n\n[参考](#CPU Turbo)\n\n## CPU Turbo';
    const blog = { removeContentTitle: true };
    const numbered = suffix.replace('#CPU Turbo', '#cpu-turbo-1');
    check(suffix, numbered);
    for (const prefix of ['', '---\ntitle: Demo\n---\n\n正文\n\n', '> ']) {
        check(prefix + suffix, prefix + suffix.replace('#CPU Turbo', '#cpu-turbo'), blog);
    }
    for (const prefix of ['***\n\n', '> ***\n\n', '## Other\n\n', '# CPU Turbo\n\n']) {
        check(prefix + suffix, prefix + numbered, blog);
    }
});

test('全量排版和提交钩子都按文件所在目录选择博客规则', async (t) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'pangu-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const script = path.join(import.meta.dirname, 'pangu.js');
    const blog = path.join(dir, 'blog', 'post.md');
    const page = path.join(dir, 'index.md');
    const source = '# CPU Turbo!\n\n[参考](#CPU Turbo)\n\n## CPU Turbo';
    await mkdir(path.dirname(blog));
    for (const args of [[], ['--files', blog, page]]) {
        await writeFile(blog, source);
        await writeFile(page, source);
        execFileSync(process.execPath, [script, ...args], { cwd: dir });
        assert.equal(await readFile(blog, 'utf8'), source.replace('#CPU Turbo', '#cpu-turbo'));
        assert.equal(await readFile(page, 'utf8'), source.replace('#CPU Turbo', '#cpu-turbo-1'));
    }
});

test('按排版后的标题顺序处理锚点冲突，跳过重复的显式 ID', () => {
    const link = '[前往](#CPU Turbo)';
    for (const previous of ['### CPU Turbo!', '### cpu turbo', '> ### CPU-Turbo', '### **CPU** Turbo']) {
        const headings = '\n\n' + previous + '\n\n### CPU Turbo';
        check(link + headings, '[前往](#cpu-turbo-1)' + headings);
    }
    check(link + '\n\n### 其他 {/* #cpu-turbo */}\n\n### CPU Turbo');
    check(link + '\n\n### CPU Turbo {/* #custom */}');
    check(link + '\n\n<span id="cpu-turbo" />\n\n### CPU Turbo');
    check(link + '\n\n<span id={"cpu-turbo"} />\n\n### CPU Turbo');
    check('# CPU Turbo\n\n' + link);
    check(link + '\n\n### ' + link + '\n\n### CPU Turbo', '[前往](#cpu-turbo)\n\n### ' + link + '\n\n### CPU Turbo');
    check('[前往](#模型 1)\n\n### 模型1!\n\n### 模型 1', '[前往](#模型-1-1)\n\n### 模型 1！\n\n### 模型 1');
    check(
        '查看API文档[CPU Turbo](#CPU Turbo)一节。\n\n### CPU Turbo',
        '查看 API 文档 [CPU Turbo](#cpu-turbo) 一节。\n\n### CPU Turbo',
    );
});

test('组合键在标签之间用空格分隔，保护表达式、按键名和示例代码', () => {
    check('按<kbd> Ctrl </kbd>+<kbd>R</kbd>开始。', '按 <kbd>Ctrl</kbd> <kbd>R</kbd> 开始。');
    check('预览(按<kbd>Ctrl+Alt+Del</kbd> )。', '预览（按 <kbd>Ctrl</kbd> <kbd>Alt</kbd> <kbd>Del</kbd>）。');
    check('按 <kbd>+</kbd> <kbd>{Ctrl+A}</kbd> <kbd>`Ctrl+A`</kbd>。');
    check('或者**<kbd>Ctrl</kbd> + M** 查看。', '或者 **<kbd>Ctrl</kbd> <kbd>M</kbd>** 查看。');
    check('<kbd>Ctrl</kbd>  <kbd>Y</kbd>', '<kbd>Ctrl</kbd> <kbd>Y</kbd>');
});

test('不改写元数据、代码、公式块、MDX 及原始换行', () => {
    const example = [
        '---',
        'description: "模型\\n1.标题API"',
        '---',
        '',
        'import X from "./组件A"',
        '',
        '{/* 元件名ID */}',
        '',
        '<X title="标题A">{name}</X>',
        '',
        ':::tip[提示]',
        '',
        '正文API:  ',
        '下一行',
        '',
        '',
        '  ~~~py',
        '  print("文档\\\\demo.cmdl")',
        '',
        '',
        '  ~~~',
        '',
        '> ```md',
        '> 汉字API',
        '> ```',
        '',
        '$$',
        '\\Delta S = [x,...,y]',
        '$$',
        ':::',
        '',
        '价格\\[2021\\]、安装路径\\MATLAB\\include。',
        '',
    ].join('\r\n');
    check('\u{FEFF}' + example, '\u{FEFF}' + example.replace('正文API:', '正文 API：'));
});

test('脚注中重叠的列表项位置不重复写入序号', () => {
    const source = '[^a]: 脚注\n    1. 一\n    2. 测试API\n       1. 三\n       2. 四\n    > 引用\n\n文本[^a]。';
    check(source, source.replace('测试API', '测试 API'));
});
