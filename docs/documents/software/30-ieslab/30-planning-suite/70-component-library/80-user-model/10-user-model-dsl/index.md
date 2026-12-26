---
title: 自定义元件模型 DSL 语言参考
description: IESLab 规划优化平台-元件库-自定义元件-表达式 DSL 语法、算子、示例与错误对照
sidebar_position: 10
---

## 功能定义

本文是**自定义元件模型 DSL**（下称"元件表达式"）的语言参考，说明在自定义元件的**变量上下界、约束、目标、节点平衡与派生统计**中如何书写表达式。它服务于能源规划优化模型，是一套通用的数学写法，与具体使用哪家求解器无关。

三件事分工明确：

- **表格负责结构**：集合、参数、变量、约束、目标、统计分别用定义表声明（见 [自定义元件模型 CSP 实例与配置指南](../20-csp-dsl/index.md)）；
- **表达式负责数学关系**：约束的 `body` / `lower_bound` / `upper_bound`、目标的 `body`、变量的上下界，都共用本文这套写法；
- **与系统约束分开**：元件内部按维度汇总用 `sum(...) in 域`；跨设备的系统约束用另一套写法（`@元件` 选择器），二者不通用、不能混写，见 [自定义系统约束 DSL 语言参考](../../../60-optimization-module/40-user-global-constraints-dsl/index.md)。

> **提示**：派生统计 / 结果统计里 `formula` 列的公式写法略有不同（支持数组运算与 `**` 乘方等），不在本文范围——请按元件的统计表说明填写。本文只讲模型表达式。

---

## 一、表达式的基本规则

### 1.1 写法与运算

一条表达式可以是：

| 能写什么 | 写法 | 说明 |
| :--- | :--- | :--- |
| 数字 | `100`、`0.5` | 普通十进制；不支持 `1e6` 这类科学计数法（写成 `1000000`），也不支持 `^`、`%`、`@` 和中文名称 |
| 名称 | 如 `Qch`、`Ahelio`、`pd` | 已在参数表、参数面板（隐式标量）、设备表列或变量表中声明，或是平台注入的全局参数/索引变量（见 [2.2 节](#22-平台自动提供的全局参数与索引)） |
| 四则运算 | `+`、`-`、`*`、`/`、一元负号 `-x` | 先乘除后加减；**乘号要写出来**，如 `2 * Qch`、`Ahelio * Kfield` |
| 括号 | `( )` | 必须配对 |
| 比较 | `<=`、`>=`、`==` | 每个表达式最多出现一个比较符；不支持 `a <= b <= c` 这种链式写法；严格不等号 `<`、`>` 不支持（请改 `<=` / `>=`，需要排除边界就留一点工程裕量） |
| 聚合 | `sum(表达式) [in 域]`、`mean(表达式) [in 域]` | 见 [1.3 节](#13-聚合sum-与-mean) |
| 数学函数 | `max(a, b)`、`min(a, b)`、`abs(x)`、`cos(x)`、`sin(x)` | `max`/`min` 固定两个参数，`abs`/`cos`/`sin` 固定一个参数；**`max`/`min`/`abs` 只能作用于参数和常数**（里面出现变量会报错，因为模型要求线性）；`cos`/`sin` 属于非线性，不用于规划模型 |

> 求解模型是线性混合整数规划，因此"变量 × 变量、变量作分母、`max/min/abs` 含变量、三角函数"这类非线性写法在保存/校验时就会直接报错并说明原因，不会拖到求解阶段。

### 1.2 名称、索引与作用域

- **名字要先声明**：表达式里用到的每个名字，必须已在参数表、参数面板（隐式标量）、设备表列或变量表中出现，或是平台注入的全局参数 / 当前作用域的索引变量。
- **下标可以不写**：变量或参数不写下标时，平台按它声明的索引，自动补上当前作用域的索引。例如逐时约束中的 `Qch` 自动当作 `Qch[pd]`；`sum(...) in field` 里的 `Ahelio` 自动当作 `Ahelio[fd]`。
- **需要指定位置时写下标**：如 `Etes[pd - 1]` 表示上一时段的存量；支持 `名称 ± 数字` 的形式；多个索引用逗号分隔，如 `Qst[pd, sd]`。
- **逐时约束还是总量约束，不需要单独指定**：表达式中出现逐时量（如某个按 `pd` 索引的变量）时，该约束就是"每个时刻都成立"的逐时约束；全是标量时就是"整体成立一次"的总量约束。

### 1.3 聚合：`sum` 与 `mean`

`sum(表达式) in 域` 表示"只在指定范围内求和，其他维度保留"。`in` 只绑定紧挨着它的 `sum` 或 `mean`。

```text
sum(Ahelio * Kfield) in field        # 只在 field（定日镜场型号）内求和，不跨时段
sum(Pcut * kydt)                     # 不写 in：把表达式里涉及的各维度全部求和
sum(Pgen * kydt) in period           # 按时段求和
sum(sum(Qch) in field) in period     # 多维度逐层求和
sum(Qch) in (field, period)          # 等价写法：括号里写多个范围
mean(etapb)                          # 对设备表全部型号取算术平均（合计 ÷ 型号行数）
mean(etapb) in turbinepower          # 指定只在某个设备集合内取平均
```

要点：

- **不写 `in 域` 的 `sum(...)`**：把表达式里出现的所有索引都求和（已经是嵌套 `sum`/`mean` 求过的范围不会重复求，避免数值被放大）。
- **域的写法**：可以写集合全名或简称（`in td` 等价于 `in TURBINEPOWER`）；大小写、`-`、`_`、空格不敏感；归一化后如果出现同名歧义，会提示你写精确的集合名。可用的域 = 平台全局的 `PERIOD`（时段）/ `MONTH`（月）/ `DAY`（日）+ 本元件声明的设备集合。
- **同一个域不要写两遍**：`in (field, field)` 会把同一维度汇总两次，平台会直接报错。
- **`mean` 只能用于设备集合**：因为设备集合的规模 = 设备表的行数，是确定的。对 `PERIOD` 这类全局维度取平均会报错，请改用 `sum(...) in period` 再自己除以常数。

### 1.4 变量表与约束表的上下界怎么填

变量表 `VarTable` 与约束表 `ConstraintTable` 的上下界列都可以留空，也同时兼容数字输入：

| 你填写的内容 | 平台怎么理解 |
| :--- | :--- |
| 留空、纯空格、没填 | 这一侧**无界** |
| `0` 或 `"0"` | **有效的 0 边界**（不是"没设置"） |
| 数字（`0.5`、`10`）或数字文本（`"0.2"`） | 常数边界 |
| 参数名或表达式（如 `MinFieldArea`、`soclow * sum(Eunit * Ktes) in thermalstorage`） | 按本文同一套写法解析的界 |
| `nan`、`inf`、布尔值、无法解析的文本（如 `"abc"`）、未声明的名字 | 该行报错（会指出是变量表还是约束表第几行），不会当成 0 或缺失悄悄处理 |

- **变量表**：`lower_bound`、`upper_bound` 两侧都可留空（无界变量）；`"0"` 是有效下界/上界。
- **约束表的两种写法（二选一，不要混用）**：
  1. **内联比较式**：`body` 写完整式子，如 `Qch <= sum(StorageChCapCoef * Eunit * Ktes) in thermalstorage`，上下界两列都留空；
  2. **上下界分列**：`body` 只写左边表达式，界填在 `lower_bound` / `upper_bound` 列——至少给一侧（`"0"` 是有效边界）；两侧都留空且 `body` 没有比较符时，会报错"约束必须至少指定一界"。
- 左右界可以同时给（同一行同时填 `lower_bound` 与 `upper_bound`），不必拆成两条；`left >= right` 会自动按 `right <= left` 理解；`left == right` 是等式约束。

---

## 二、关键字、函数与条件列

### 2.1 运算符、函数与保留字

| 类别 | 写法 | 说明 |
| :--- | :--- | :--- |
| 算术运算 | `+` `-` `*` `/`、一元负号 `-x` | 先乘除后加减；`/` 是元件表达式中的普通除法（系统约束才规定只能用 `div(a, b)`） |
| 比较 | `<=` `>=` `==` | 每个表达式至多一个；`<` `>` 会报错 |
| 聚合 | `sum(表达式) [in 域]`、`mean(表达式) [in 域]` | `in` 只绑定紧邻的 `sum`/`mean`；域可省略、可写多个 |
| 函数 | `max(a, b)`、`min(a, b)`、`abs(x)`、`cos(x)`、`sin(x)` | `max/min/abs` 只能作用于参数与常数；`cos/sin` 不用于规划模型 |
| 数字 | `100`、`0.5` | 不支持科学计数法（`1e6` 写 `1000000`）、`^`、`%`、`@`、中文名称 |
| 保留字 | `sum`、`mean`、`max`、`min`、`abs`、`cos`、`sin`、`in` | 不能用作参数名或变量名 |
| 全局索引集合 | `PERIOD`（时段，简称 `pd`）、`MONTH`（月，`m`）、`DAY`（日，`d`） | 平台声明，不加元件 id 后缀 |

### 2.2 平台自动提供的全局参数与索引

以下名字由平台自动注入，**表达式里直接引用即可，不要在自己的参数表里重复声明**：

| 名称 | 含义 | 用法提示 |
| :--- | :--- | :--- |
| `kydt` | 该典型日代表的天数（如月度典型日代表 28–31 天，则为 28–31） | 按 `PERIOD` 索引，直接写 `kydt` 会自动补上当前时段 |
| `crf` | 投资年化系数（把一次性投资折算到每年的系数） | 投资类目标式里与投资额相乘 |
| `pscale` | 典型日缩放系数 | 投资类目标式里与 `crf` 一起使用 |
| `pdinday` | 每天的时段数（通常为 24） | 日末判断等条件里使用，如 `(pd % pdinday) == (pdinday - 1)` |
| `PenaltyRen` | 新能源弃电惩罚单价 | 弃电 / 弃热惩罚项使用 |
| `Penalty_powun` | 电力不平衡惩罚单价 | 一般不用在自定义元件里，供内置保供约束使用 |

### 2.3 条件列 `condition` 怎么写

约束的 `condition` 列用来指定"这条约束在哪些情况下生效"，写的是一个判断式：

- 支持的运算：`+ - * /`、取余 `%`、整除 `//`、比较（`==`、`!=`、`>`、`>=`、`<`、`<=`）；
- 多个条件用 `and` 连接；**不支持 `or`**（需要"或"的关系请拆成多条约束）；
- 条件里可以直接引用参数、变量、索引变量（`pd`、`m`、`d`）和全局参数；
- 无条件生效时填 `true`（留空也可以）；
- 取余请用 `%`，整除请用 `//`；条件里引用未声明的名字会报错并列出可用名字。

示例：`pd >= 1`（除初始时段外都成立）、`(pd % pdinday) == (pdinday - 1)`（每个典型日的最后一个时段）、`MinStorageCap > 0`（只有该参数大于 0 时才生效）。

---

## 三、示例

### 3.1 变量表与约束表

```text
var = { name: "Kfield", indices: ["fd"], domain: "integer",
        lower_bound: "0", upper_bound: "", role: "investment", flow_role: "None",
        label: "镜场型号份数", unit: "份" }                     # 下界是有效的 0；上界留空 = 无界

var = { name: "Qch", indices: ["pd"], domain: "real",
        lower_bound: "0", upper_bound: "", role: "heat_input", flow_role: "None",
        label: "充热功率", unit: "kWth" }
```

```text
# 写法①：内联比较式（上下界两列留空）
constraint = { name: "tes_charge_cap", label: "储热充热上限", condition: "true", role: "coupling",
               lower_bound: "", upper_bound: "",
               body: "Qch <= sum(StorageChCapCoef * Eunit * Ktes) in thermalstorage" }

# 写法②：body 只写左边的量，界放在上下界列（至少一侧有效；0 是有效边界）
constraint = { name: "tes_soc_low", label: "储热存量下限", condition: "true", role: "operational",
               lower_bound: "soclow * sum(Eunit * Ktes) in thermalstorage", upper_bound: "",
               body: "Etes" }

# 双边界：同一行同时给上下界
constraint = { name: "tes_soc_band", label: "储热存量区间", condition: "true", role: "operational",
               lower_bound: "soclow * sum(Eunit * Ktes) in thermalstorage",
               upper_bound: "socup * sum(Eunit * Ktes) in thermalstorage",
               body: "Etes" }
```

### 3.2 逐时递推、聚合与条件

```text
constraint = { name: "tes_balance", label: "储热 SOC 动态递推", condition: "pd >= 1", role: "operational",
               body: "Etes == Etes[pd - 1] + mean(etach) * Qch - Qdis / mean(etadis)" }

constraint = { name: "field_alloc", label: "镜场集热分配", condition: "true", role: "coupling",
               body: "Qch + Qpb + Qcurt == sum(dnipd * FieldRho * FieldEtarec / 1000 * Ahelio * Kfield) in field" }

constraint = { name: "tes_eod_restore", label: "日末存量恢复", condition: "(pd % pdinday) == (pdinday - 1)",
               role: "operational",
               body: "Etes == socini * sum(Eunit * Ktes) in thermalstorage" }
```

### 3.3 目标函数

```text
objective = { name: "invest", label: "投资成本", role: "investment", sense: "minimize",
              body: "(sum(Ahelio * Kfield * FieldPurchaseCost) in field + sum(Punit * Kturb * PowerPurchaseCost) in turbinepower + sum(Eunit * Ktes * StoragePurchaseCost) in thermalstorage) * crf * pscale / 10000" }

objective = { name: "var_om", label: "年可变运维成本", role: "operational", sense: "minimize",
              body: "sum((Pgen - Pcut) * kydt) in period * mean(VariableOMCost) / 10000" }
```

### 3.4 常见修正

```text
# 链式比较（不支持）→ 改为上下界分列，或拆成两条单边约束
Qch <= Qdis <= 100
# 改为：body "Qch" + upper_bound "100"（或一条 Qch <= Qdis，另一条 Qdis <= 100）

# 漏运算符（如 2 x）→ 补上显式运算符
2 * x
```

---

## 常见错误与处理

| 报错关键词 / 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| 不支持链式比较（如 `a <= b <= c`） | 一个表达式写了多个比较符，或界列与内联比较混用 | 只保留一个比较式；双边限制用上下界两列，或拆成两条单边约束 |
| 缺少运算符 / 两个操作数不能直接相邻 | 如 `2 x`、漏写 `*` | 补上 `*`，如 `Ahelio * Kfield` |
| 运算符后意外结束 / 右侧缺少操作数 | 如 `Qch +` 后面没有内容 | 补全右操作数，如 `Qch + Pcut` |
| 括号未闭合 / 缺少配对的右括号 / 多余 `)` | 括号多写、漏写或错位 | 按提示补齐或删除 `)`，检查 `sum(...)`、`max(...)` 是否配对 |
| 未登记的域 | 域名拼错，或集合没有在集合表声明 | 按报错里的可用域清单核对；可以写集合名或简称，如 `field` / `fd` |
| 域归一化后多义 / 是多个集合的简称 | 两个集合去掉分隔符后重名，或简称不唯一 | 写精确的集合名 |
| 没有可聚合的索引符号 | 不写域的 `sum(...)` 里没有任何可求和的符号（如 `sum(100)`） | 写明 `in 域`，或让括号里包含带索引的参数/变量 |
| `in (...)` 里域重复 | 同一个域在括号里写了两次 | 去重（重复汇总会把结果放大到域大小的倍数） |
| 索引未在作用域内 / 下标注入失败 | 引用的变量声明了某个索引，但约束或聚合没有覆盖这个维度 | 把约束索引到该集合，或改写成 `sum(表达式) in 域` |
| 名称未声明 | 用了未在参数表、设备表列、参数面板、变量表中出现的名字 | 补声明；全局参数 `kydt/crf/pscale/pdinday` 无需声明，也不要重名 |
| `mean(...)` 的域规模未知 | 对 `PERIOD` 等全局维度用了 `mean` | `mean` 只用于设备集合；全局维度改用 `sum(...) in period` 后自行除以常数 |
| 严格不等号 `<` / `>` | 线性模型不支持严格不等式 | 改为 `<=` / `>=`；需要排除边界时加最小工程裕量 |
| 不支持科学计数法 / 无法识别的字符 | 写了 `1e6`、`^`、`%`、`@`、中文名称等 | 改普通数字（`1000000`），用 `*` 表示乘法；元件表达式不支持幂、百分号、`@` |
| 变量 × 变量 / 变量作分母 / `max()` 含变量 / `cos()`、`sin()` | 表达式是非线性的，不满足线性模型要求 | 线性化：变量相乘改成"参数 × 变量"或加辅助变量；变量作分母改写成比例式或分段线性；`max/min/abs` 只用于参数与常数；`cos/sin` 不用于规划模型 |
| 条件里用了 `or` / 条件引用了未声明符号 | 条件列不支持 `or`，或名字拼错 | 多条约束代替 `or`，多个条件用 `and` 合并；名字按报错列出的可用清单修正 |
| 约束 `body` 未含比较符 / 至少指定一界 | `body` 只写了左边表达式，上下界两列又都留空 | 二选一：`body` 写完整比较式，或在 `lower_bound` / `upper_bound` 至少填一侧（`"0"` 是有效边界） |
| 上下界值非法 / 行级解析失败 | 界列填了 `nan`/`inf`/布尔值/无法解析的文本，或下限大于上限 | 填有限实数文本（`"0"`、`"0.2"`）、数字、参数名或合法表达式；留空 `""` 表示该侧无界 |
| 结果统计表的 `direction` / 选择列不合法 | 手写大小写或词表不符 | 用下拉选项：`direction` 小写 `supply`/`load`，`energy` 首字母大写，空选项填 `None`/`none` 或留空 |

---

## 使用限制

- **线性混合整数规划**：模型表达式必须是线性的（变量 × 常数/参数、变量相加、变量 ÷ 常数）；`max/min/abs` 只能作用于参数与常数；变量相乘、变量作分母、`cos/sin` 等非线性写法会在保存/校验时被拦截。
- **单比较式**：`body` 至多一个比较符；不支持链式比较和严格不等号。
- **数字与名称**：不支持科学计数法、幂运算 `^`、百分号 `%`（条件列除外）、`@`、中文变量/参数名；保留字不能作符号名。
- **聚合域**：`mean` 只支持设备集合；不写域的 `sum` 按表达式里出现的各维度求和（已嵌套聚合的范围不重复求）；域必须已在集合表登记且简称唯一。
- **上下界列**：文本可留空、`0` 是有效边界、数字与数字文本都兼容；非法文本报错；约束必须至少指定一侧有效边界（`body` 内联比较式或上下界列二选一，不能混用）。
- **两套 DSL 不混用**：元件表达式用 `sum(...) in 域` 和普通除法 `/`；系统约束用 `sum(...) @ 元件`、`div(a, b)` 和 `kydt`。两者请分别参考各自的语言说明。