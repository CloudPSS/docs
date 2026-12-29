# CloudPSS MCP 

本文档说明如何在不同智能体（Agent）中接入 **CloudPSS MCP** 服务，以及如何完成身份认证。

## 功能定义

**CloudPSS MCP**（Model Context Protocol）服务用于在 AI Agent 与 **CloudPSS** 仿真平台之间建立标准化通信通道，使智能体能够在授权范围内调用 **CloudPSS** 的计算、建模与资源管理能力。

基础架构流程如下

```
AI Agent
   ↓ (MCP Tool Call)
MCP Server
   ↓ (RPC / Context Binding)
SimStudio Client 
   ↓
模型搭建 / 拓扑编辑 / 仿真计算
```

## 功能说明

通过 MCP 协议，AI Agent 可以以统一的工具接口访问 **CloudPSS** 系统能力，包括但不限于：

- 仿真任务创建与执行
- 模型参数配置与修改
- 计算结果查询与回传
- 多会话（connection）上下文管理

每个 connection 对应一个 CloudPSS 项目上下文，所有操作均在指定上下文中执行。

### 服务地址

**CloudPSS MCP** 服务支持公网平台和私有部署两种接入方式，根据当前所处环境，选择对应的 MCP 接入地址：

| 环境 | 描述 | MCP 接入地址 |
| --- | --- | --- |
| **公网平台** | **CloudPSS** 公网：`https://cloudpss.net` | `https://cloudpss.net/api/mcp` |
| **私有部署** | 部署在私有服务器上，IP 地址例如：`http://10.42.0.1` | `http://10.42.0.1/api/mcp` |

:::tip
下文中所有示例均使用公网平台地址 `https://cloudpss.net/api/mcp`，请根据实际环境替换为对应地址。私有部署无 https 服务，需使用**不支持 OpenAuth 接入**方法
:::


## 接入流程

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<Tabs>
<TabItem value="case1" label="Claude 中接入 MCP 服务器">

**添加 MCP 服务器**

方式一：CLI

在 Claude 命令行中执行以下命令：

```bash
claude mcp add --transport http cloudpss-mcp https://cloudpss.net/api/mcp
```

方式二：配置文件

```json
{
  "mcpServers": {
    "cloudpss-mcp": {
      "type": "http",
      "url": "https://cloudpss.net/api/mcp",
      "headers": {
        "Authorization": "Bearer ${MY_SERVICE_TOKEN}"
      }
    }
  }
}
```

**查看与认证**

```bash
claude mcp list：列出所有 MCP 服务及连接状态
claude mcp get：查看单个服务配置与状态
claude mcp remove：移除服务
claude mcp login / claude mcp logout：远程 OAuth 登录/清除凭据
claude mcp reset-project-choices：重置项目 .mcp.json 的信任确认
```

在 Claude Code 会话内输入 /mcp：查看状态、完成 OAuth 授权、启停服务或重连（如 /mcp reconnect all）

</TabItem>

<TabItem value="case2" label="OpenCode 中接入 MCP 服务器">

**配置 MCP 服务器**

方式一：CLI

```bash
opencode mcp add cloudpss-mcp --url https://cloudpss.net/api/mcp
```

方式二：配置文件

在 OpenCode V1 配置文件（opencode.json/opencode.jsonc）的 `mcp` 字段下定义 MCP 服务器。为每个 MCP 指定一个唯一名称，后续可在提示词中通过该名称引用。

```json v1 版本
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "cloudpss-mcp": {
      "type": "remote",
      "url": "https://cloudpss.net/api/mcp",
      "enabled": true
    }
  }
}
```

在 OpenCode V2 配置文件（opencode.json/opencode.jsonc）的 `mcp.servers` 字段下定义 MCP 服务器，而且没有 enabled 字段（用 disabled 反过来控制）


```json v2 版本
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "cloudpss-mcp": {
        "type": "remote",
        "url": "https://cloudpss.net/api/mcp",
        "disabled": false
      }
    }
  }
}
```

**OAuth 认证**

OpenCode 会在首次使用 MCP 时提示进行认证，在 OpenCode **设置/扩展/MCP** 中找到 **cloudpss-mcp** 然后点击登录按钮。也可以使用以下命令手动触发：

```bash
opencode mcp auth cloudpss-mcp
```

![OpenCode 扩展 MCP](opencode-config.png)

![OpenCode 认证](opencode-authorization.png)

进入授权页面，点击**允许访问**

![允许访问](cloudpss-mcp-opencode-authorization.png)


</TabItem>

<TabItem value="case3" label="ChatGPT 中接入 MCP 服务器">

**配置 MCP 服务器**

方式一：CLI

如果安装了 Codex CLI，可以直接执行以下命令：
```bash 
codex mcp add cloudpss-mcp --url https://cloudpss.net/api/mcp
```

方式二：配置文件

在 ChatGPT 配置文件中添加 **CloudPSS MCP** 服务：

```bash
[mcp_servers.cloudpss-mcp]
url = "https://cloudpss.net/api/mcp"
http_headers = { "Authorization" = "Bearer 你的 SDK_TOKEN" }
```

方式三：手动配置

![手动添加 mcp 插件](add-codex-mcp-config.png)

![手动配置 mcp 插件](codex-mcp-config.png)

**OAuth 认证**

**CloudPSS MCP** 服务器支持 OAuth 认证。在 ChatGPT 命令行中执行以下命令完成登录授权

```bash
codex mcp login cloudpss-mcp
```

![Codex 认证](codex-authorization.png)


进入授权页面，点击**允许访问**

![允许访问](cloudpss-mcp-codex-authorization.png)

</TabItem>

<TabItem value="case4" label="WorkBuddy 中接入 MCP 服务">

**添加 MCP 服务器**

1. 点击**专家·技能·连接器**
2. 点击**连接器**
3. 点击**自定义连接器**

![打开自定义连接器](workbuddy-mcp-open.png)

配置 **CloudPSS MCP** 服务器：

```json
{
  "mcpServers": {
    "cloudpss-mcp": {
      "type": "remote",
      "url": "https://cloudpss.net/api/mcp",
      "enabled": true
    }
  }
}
```

![配置 CloudPSS MCP](workbuddy-mcp-conifg.png)

**OAuth 认证**

首次配置需要认证：

![WorkBuddy 认证](workbuddy-authorization.png)

进入授权页面，点击**允许访问**

![允许访问](cloudpss-mcp-workbuddy-authorization.png)

</TabItem>

<TabItem value="case5" label="ZCode 中接入 MCP 服务器">

**添加 MCP 服务器**

1. 打开 ZCode 客户端的 Settings → MCP（设置 → MCP）。
2. 在该页面中直接新增、编辑、启用/禁用 MCP 服务。

![Zcode 手动配置](zcode-mcp-add.png)

**OAuth 认证**

首次配置需要认证：

![Zcode 授权](zcode-mcp-config.png)

进入授权页面，点击**允许访问**
![允许访问](cloudpss-mcp-zcode-authorization.png)

</TabItem>

<TabItem value="case6" label="Deepseek Harness 中接入 MCP 服务器">

**添加 MCP 服务器**

1. 打开左侧 插件，在 实验性插件 下找到 连接器 并启用。
2. 切到新出现的 连接器 标签，在「官方连接器」下方找到 自定义 MCP 服务器，点 添加 MCP 服务器。
3. 填写：
  - 名称：工具命名空间。
  - 连接方式：选 URL（远程服务器走 Streamable HTTP）。
  - URL：填 MCP 服务端点，例如 `https://cloudpss.net/api/mcp`。
  - 认证：根据服务选择 无、Bearer 令牌（填令牌）或 OAuth；OAuth 保存后在页面账号区块点 连接 完成授权。需要额外请求头可点 添加请求头。
4. 保存，再点测试连接。成功会显示「连接成功，共 N 个工具」。

![启用连接器](open-connectors.png)

![添加 MCP 服务器](deepseek-mcp-add.png)

![配置 MCP 服务器](deepseek-mcp-config.png)

![允许访问](cloudpss-mcp-deepseek-authorization.png)


</TabItem>

<TabItem value="case7" label="非 OpenAuth 接入 MCP 服务器">

**CloudPSS MCP** 服务支持通过身份认证流程完成登录授权。如果当前智能体不支持该认证流程，可使用 [SDK Token](../../software/50-user-center/40-general-account-settings/30-sdk-token-managemment/index.md) 方式进行认证。

1. 申请 **CloudPSS SDK Token**

- 登录 **CloudPSS** 用户中心。
- 进入 **设置** → **SDK Token 管理**。
- 勾选上对应的 MCP 权限，申请并获取 Token。

:::info
如何申请 SDK Token，详情参考 [SDK Token 管理](../../software/50-user-center/40-general-account-settings/30-sdk-token-managemment/index.md) 页面
:::
 
2. 在请求头中携带 Token

在调用 MCP 接口时，于 HTTP 请求头中添加 `authorization` 字段，格式如下：

```http
authorization: Bearer <你的 SDK Token>
```

示例：

```http
GET /api/mcp HTTP/1.1
Host: cloudpss.net
authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
:::warning
Token 具有访问权限，请妥善保管，避免泄露。
:::

</TabItem>



</Tabs>

## 工作流程


MCP 配置成功后，打开 **SimStudio** 界面，鼠标单击右下角按钮。

![复制当前连接的 ID](copy-id.png )

**CloudPSS MCP** 连接管理工具：
- **`list_connections`** — 列出当前可用的 RPC 客户端连接。
- **`get_connection`** - 查看指定连接的详细信息（在线状态、用户、产品、版本等）

**工作流：**

1. 如需确认可用连接，调用 `list_connections`。
2. 后续所有 **CloudPSS** 操作直接调用对应工具。

##  常见问题

接入后无响应？

:   确认使用的 MCP 地址与当前网络环境一致。

智能体不支持自动认证流程怎么办？

:   请参考本文档 [不支持 OpenAuth 接入](#接入流程) 情况，使用 **CloudPSS SDK Token** 方式手动在请求头中完成认证。

## 相关链接

- [Claude 配置](https://code.claude.com/docs/zh-CN/mcp)
- [OpenCode 配置](https://opencode.ai/docs/mcp-servers/)
- [ChatGPT 配置](https://developers.openai.com/plugins/deploy/connect-chatgpt)
- [WorkBuddy 配置](https://www.codebuddy.cn/docs/ide/User-guide/MCP)
- [ZCode 配置](https://zcode.z.ai/cn/docs/mcp-services)
- [DeepSeek Harness 配置](https://deepseekdocs.com/docs/features/mcp)