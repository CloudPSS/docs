---
title: "频率相关传输线"
description: "介绍频率相关传输线模型的基本原理、参数配置、使用方法以及工程应用。"
sidebar_position: 11
tags:
  - emtlab
  - components
  - transmission-line
  - frequency-dependent
  - cable
  - advanced
---

# 频率相关传输线

## 元件定义

CloudPSS 频率相关传输线模型是电磁暂态仿真（EMT）中的高精度线路模型，基于相域（Phase Domain）直接建模方法。与常规集总参数模型（如 PI 模型）或常参数模型（如 Bergeron 模型）不同，该模型完整考虑了线路参数在宽频范围内的频率依赖性，能够描述输电线路、电缆线路以及多导体传输系统在不同频率下的电气特性变化。与传统固定参数线路模型相比，频率相关传输线额外考虑：

- 导体趋肤效应及邻近效应
- 地回路阻抗的频率依赖性
- 电感与电容的频率依赖性
- 电缆屏蔽层和铠装层影响
- 多导体之间的电磁耦合

该模型适用于以下场景：

- 地下电缆：城市输电、变电站连接等暂态分析
- 海底电缆：HVDC 输电等 EMT 仿真
- 电缆混合线路：新能源送出、电缆-架空线过渡段分析
- 多芯电缆：复杂电缆系统暂态研究
- HVDC 输电系统：极性反转、故障暂态等研究


## 元件说明

### 属性

CloudPSS 元件包含统一的**属性**选项，其配置方法详见 [参数卡](docs/documents/software/10-xstudio/20-simstudio/40-workbench/20-function-zone/30-design-tab/30-param-panel/index.md) 页面。

import Parameters from './_parameters.md'

<Parameters/>

### 引脚

import Pins from './_pins.md'

<Pins/>


## 使用说明

### 模型原理

#### 分布参数线路模型

传输线满足电报方程：

$$
\frac{\partial V}{\partial x} = -\left[ R(\omega) + j\omega L(\omega) \right] \cdot I = -Z(\omega) \cdot I
$$

$$
\frac{\partial I}{\partial x} = -\left[ G(\omega) + j\omega C(\omega) \right] \cdot V = -Y(\omega) \cdot V
$$

其中：

| 参数 | 含义 |
|------|------|
| $R$ | 单位长度电阻矩阵 |
| $L$ | 单位长度电感矩阵 |
| $G$ | 单位长度电导矩阵 |
| $C$ | 单位长度电容矩阵 |

对于实际线路，$R$、$L$、$G$、$C$ 均与频率相关，因此采用频域阻抗和导纳描述线路频率响应。

#### 相域直接建模原理

传统频率相关线路模型（如 JMarti 模型）采用模域（Modal Domain）方法：首先通过频率相关的变换矩阵将相域参数对角化，在模域中对各模态独立进行 Vector Fitting 拟合，最后通过反变换将结果映射回相域。该方法要求线路具有对称或完全换位的几何结构，且变换矩阵在宽频范围内近似为常数矩阵；对于非对称线路（如非换位架空线、多芯电缆），常数变换矩阵会引入误差。

CloudPSS 频率相关传输线采用相域（Phase Domain）直接建模方法，直接在相域中对特征导纳矩阵 $Y_c(\omega)$ 和传播函数矩阵 $H(\omega)$ 进行拟合，无需经过模域变换。其核心优势在于：

- 避免变换矩阵的频率依赖问题：相域拟合无需假设变换矩阵为常数，自然适用于任意几何结构的非对称线路。
- 统一处理多导体耦合：各相之间的电磁耦合直接在矩阵层面建模，无需解耦。
- 更高的非对称线路精度：对于电缆-架空线混合线路、非换位线路等复杂场景，相域方法避免了模域反变换带来的误差。

两种方法的主要区别如下：

| 特性 | 相域直接建模（CloudPSS） | 模域建模（JMarti） |
|------|------------------------|------------------------------|
| 数学基础 | 直接在相域求解，无需变换矩阵 | 模域变换后独立建模，再反变换回相域 |
| 适用线路 | 任意几何结构，包括非对称线路 | 假设对称或完全换位 |
| 变换矩阵 | 无需显式构造 | 假设为常数矩阵（或弱频率相关） |
| 精度 | 更高，尤其非对称线路 | 对称线路足够，非对称有误差 |
| 计算量 | 较大（矩阵维度高） | 较小（各模态独立处理） |

**与模域模型的兼容性**：从数学原理上看，相域直接建模与模域建模并非互斥，而是同一物理问题的两种数学表述。当线路具有完全对称或理想换位的几何结构时，模域变换矩阵在宽频范围内退化为常数矩阵，此时模域方法（JMarti）与相域方法在数学上等价。因此，CloudPSS 的相域模型在原理上兼容 JMarti 模型的适用场景。

### 模型特点

CloudPSS 频率相关传输线模型的核心特点体现在三个层面：首先，在物理机理层面，模型完整考虑了导体参数的频率依赖性，包括高频下电流向导体表面集中导致的趋肤效应、交流电阻增大以及电感变化，从而能够准确描述线路在宽频范围内的损耗特性；其次，在结构建模层面，模型支持建立完整的多导体阻抗矩阵，可同时考虑主导体、绝缘层、金属屏蔽层、铠装层及外护套等多层结构之间的电磁耦合；最后，在应用场景层面，得益于上述宽频参数建模与多导体耦合分析能力，该模型适用于快速开关过程、电缆充放电、高频谐振、故障暂态以及 HVDC 极性反转等多种复杂暂态过程的仿真分析。

### 频域参数计算与导入

#### 概述

CloudPSS 频率相关传输线支持两种途径获取频域参数：一是通过模型自带的向导功能直接计算，用户输入线缆物理参数、频域拟合相关参数以及导体层结构相关参数，平台内部自动完成频域参数计算与 Vector Fitting 拟合；二是导入 PSCAD 线路常数程序（LCP）生成的 `.clo` 参数文件，复用已有模型数据。建议优先通过向导功能计算，便于直接调整拟合参数、极点数与权重；若已有成熟的 PSCAD 电缆模型，可选择导入以复用参数。

#### 通过向导功能计算

**计算流程**

通过向导功能计算分为两个阶段：**配置阶段**（用户输入）与**计算阶段**（平台内部自动执行）。

**配置阶段**

1. **线缆物理参数配置**：输入线路长度、大地/海洋电阻率、基准频率、大地/海洋相对磁导率
2. **频域拟合参数配置**：设置分析频段、特征根求解、$Y_c$ 与 $H$ 的 Vector Fitting 参数
3. **导体层结构配置**：配置导体排列方式、导体数量，以及每层导体的几何、材料与位置参数

完成上述配置后，点击 `计算`，平台内部自动完成以下步骤：

**计算阶段**

1. **宽频参数计算**：基于配置计算频域串联阻抗矩阵 $Z(\omega)$ 与并联导纳矩阵 $Y(\omega)$
2. **求解 $Y_c$ 与 $H$**：通过特征根提取与模态变换，计算特征导纳矩阵 $Y_c(\omega)$ 与传播函数矩阵 $H(\omega)$
3. **Vector Fitting 拟合**：将 $Y_c(\omega)$ 与 $H(\omega)$ 拟合为极点-留数形式的有理函数
4. **无源性检验与强制**：检查并修正模型的无源性，确保时域仿真稳定
5. **输出拟合结果**：生成时域可用的 $Y_c$ 和 $H$ 拟合数据，供电磁暂态仿真调用

**线缆物理参数配置**

| 参数 | 单位 | 默认值 |
|------|------|------|
| 线缆距离 | km | 100 |
| 大地/海洋电阻率 | Ω/m | 100 |
| 基准频率 | Hz | 50 |
| 大地/海洋相对磁导率 | / | 1 |

**频域拟合参数配置**

| 参数 | 单位 | 默认值 |
|------|------|------|
| 特征根求解最大迭代次数 | / | 10 |
| 特征根目标误差 | / | 1e-8 |
| 曲线拟合目标误差 | / | 0.002 |
| 分析频率上限 | Hz | 0.5 |
| 分析频率下限 | Hz | 1e6 |
| 分析频率点数 | Hz | 101 |
| Yc 最大极点数量 | / | 20 |
| Yc 允许误差 | / | 0.002 |
| Yc 低频权重 | / | 1 |
| Yc 中频权重 | / | 1000 |
| Yc 高频权重 | / | 1 |
| Yc 迭代次数 | / | 5 |
| H 最大极点数量 | / | 20 |
| H 允许误差 | / | 0.002 |
| H 低频权重 | / | 1 |
| H 中频权重 | / | 1000 |
| H 高频权重 | / | 1 |
| H 迭代次数 | / | 5 |

**导体层结构配置**

配置文件用于定义电缆的多层导体结构，包括导体排列方式、导体数量以及每层导体的详细参数。

**顶层参数**

| 参数 | 说明 | 默认值 |
|------|------|------|
| 导体排列方式 | 电缆导体的空间排列形式（如水平、三角形等） | 三角形 |
| 导体数量 | 电缆包含的导体总数，可新增或删减 | / |

**每层导体参数**

每层导体（或导电层）需配置以下参数：

| 参数 | 说明 | 默认值 |
|------|------|------|
| Cable Num | 填写本行导体编号。注意生成的参数文件的编号和前台线缆元件编号将和表中编号一致。前台元件中，假如设置 N.o.Cables=3，层数设置第一根为 conductor，第二根为 conductor/sheath，第三根为 conductor/sheath/armour，则对应本配置文件的编号应该为：1-导体1的 conductor；2-导体2的 conductor；3-导体2的 sheath；4-导体3的 conductor；5-导体3的 sheath；6-导体3的 armour | / |
| Outer Conductor Num | 填写本行导体外层的导体编号。填写 0 时标识本行导体为最外层导体，外面为海洋或大地 | / |
| Cable X | 当本行导体为最外层导体时，填写笛卡尔直角坐标系下的 x 坐标，单位为 m。当本行导体为内层导体时，填写截面的极坐标系下的轴心距 | / |
| Cable Y | 当本行导体为最外层导体时，填写笛卡尔直角坐标系下的 y 坐标，正值表示在地平面/海平面以下，单位为 m。当本行导体为内层导体时，填写截面的极坐标系下的相角值，单位为 Deg | / |
| ShuntConductance | 当线缆在海平面以上时的并联电导，默认可以填写 1E-11 | 1E-11 |
| Outer Radius | 填写本行导体的最外层半径。如果本行导体的外层存在电介质，填写该电介质的外半径 | / |
| Conductor layer outer radius | 填写本行导体的导体层外半径 | / |
| Conductor layer inner radius | 填写本行导体的导体层内半径。如果是实心导体，填写 0 | / |
| Resistivity | 导体电阻率 | / |
| Relative Permeability | 导体相对磁导率 | / |
| Outer Insulator Relative Permittivity | 外部电介质相对介电常数 | / |
| Outer Insulator Relative Permeability | 外部电介质相对磁导率 | / |
| Inner Insulator Relative Permittivity | 内部电介质相对介电常数 | / |
| Inner Insulator Relative Permeability | 内部电介质相对磁导率 | / |

**计算输出**

向导计算完成后，拟合结果将直接写入元件的 **Yc 及 H 参数设定** 参数组中，包括：

- **特征导纳矩阵 $Y_c$**：描述线路端口电压-电流关系
- **传播函数矩阵 $H$**：描述行波沿线传播特性

两者均以**极点-留数形式**存储：

$$
Y_c(s) \approx \sum_{n=1}^{N} \frac{C_n}{s - a_n} + D + s \cdot E
$$

$$
H(s) \approx \sum_{n=1}^{N} \frac{C_n}{s - a_n} \cdot e^{-s\tau} + D
$$

其中：

- $a_n$：极点（复数）
- $C_n$：留数矩阵（复数矩阵）
- $D, E$：直接传输项
- $\tau$：时间延迟（仅 $H$ 有）

#### 从 PSCAD 导入

**文件类型与结构**

除通过向导功能直接计算外，CloudPSS 频率相关传输线支持导入 PSCAD 线路常数程序（LCP）生成的 `.clo` 外部参数文件，文件中包含特征导纳 $Y_c$ 和传播函数 $H$ 的拟合数据，是频率相关相域模型的核心输入数据。

PSCAD 的 LCP 接收的是原始几何参数（导体半径、土壤电阻率、埋深等），输出的是频域中的两个核心矩阵：

- **$Y_c(\omega)$**：特征导纳矩阵
- **$H(\omega)$**：传播函数矩阵

PSCAD 内部同样执行 Vector Fitting 算法，将 $Y_c(\omega)$ 和 $H(\omega)$ 拟合成极点-留数形式。

注意：`.clo` 文件中不包含原始的 $Z(\omega)$、$Y(\omega)$ 矩阵，也不包含互阻抗、自阻抗的原始频域数据，只包含拟合后的极点-留数参数。

**PSCAD 建模流程**

**地下电缆建模**

1. 在 PSCAD 中创建电缆段（Cable），选择 Frequency Dependent (Phase) Model
2. 配置电缆截面参数：
   - 导体层（Core Conductor）：半径、电阻率
   - 绝缘层（Insulation）：相对介电常数、厚度
   - 半导电层（Semi-Conducting Layers）：厚度（可选）
   - 护套层（Sheath）：半径、电阻率
   - 铠装层（Armour）：半径、电阻率（可选）
   - 外护层（Outer Covering）：相对介电常数
3. 配置电缆敷设参数：埋深、水平间距、排列方式（水平/三角形）
4. 求解电缆常数，生成 `.clo` 文件

**clo 文件路径**：`PSCAD 项目文件夹 → <project_name>.gf42 → <segment_name>.clo`

**管道型电缆建模**

1. 在 PSCAD 中选择 Pipe-Type Cable 模型
2. 配置管道参数：管道内径、外径、材料
3. 配置内部电缆参数（同轴电缆）
4. 求解生成 `.clo` 文件

**导入 CloudPSS**

1. 在 CloudPSS 画布中添加 **频率相关传输线** 元件
2. 选中元件进入参数配置界面
3. 在 **Yc 及 H 参数设定** 中，点击 `编辑数据`，导入 PSCAD 导出的 `.clo` 文件
4. 填写其他参数
5. 确认 **N.o. Cables** 参数与参数文件中的导体数量一致

### Vector Fitting 算法原理

#### 基本迭代原理

Vector Fitting 通过引入辅助函数 $\sigma(s)$ 实现极点迭代。设当前迭代步的初始极点为 $a_n$，构造：

$$
\sigma(s) = 1 + \sum_{n=1}^{N} \frac{\tilde{c}_n}{s - a_n}
$$

假设 $\sigma(s)$ 的零点即为待拟合函数 $f(s)$ 的真实极点，则乘积 $\sigma(s) \cdot f(s)$ 的极点仍位于 $a_n$：

$$
\sigma(s) \cdot f(s) = \sum_{n=1}^{N} \frac{c'_n}{s - a_n} + d' + s \cdot h'
$$

联立两式，通过最小二乘法求解 $\tilde{c}_n$、$c'_n$、$d'$、$h'$，进而通过 $\sigma(s)=0$ 的根更新极点位置。迭代数次后，极点收敛至最优值。若系统含有复数共轭极点与留数，可将对应的两项系数改写为实部与虚部形式后再进行最小二乘求解。

#### 特征导纳 $Y_c$ 的拟合

**第一步：Trace Fitting 求解极点**

为降低多端口矩阵拟合的复杂度，首先对 $Y_c$ 的迹（Trace）进行拟合：

$$
\text{Tr}\{Y_c(\omega)\} = \sum_{i} Y_{c,ii}(\omega)
$$

由于矩阵的迹等于其特征值之和，因此迹函数包含了矩阵极点求解所需的关键信息。通过 Trace Fitting 迭代收敛后，得到 $Y_c$ 的极点集合。

**第二步：留数计算与模型降阶**

极点确定后，针对完整的 $Y_c(\omega)$ 矩阵，通过最小二乘法计算各元素的留数矩阵。若考虑频率权重，可将 $Y_c(\omega)$ 乘以权重函数 $W(\omega)$：

$$
Y_{cw}(\omega) = W(\omega) \cdot Y_c(\omega)
$$

为消除过拟合并降低模型阶数，采用模型降阶（Model Order Reduction, MOR）技术。将待降阶系统的系数矩阵 $\mathbf{A}$ 的实部与虚部纵向排列后，进行奇异值分解（SVD）：

$$
\mathbf{A} = \mathbf{U} \mathbf{\Sigma} \mathbf{V}^T
$$

筛选奇异值，滤除小于最大奇异值 $0.2\%$ 的奇异值分量，相应缩减 $\mathbf{U}$ 和 $\mathbf{V}$ 的维数，得到降阶后的紧凑模型。

#### 传播函数 $H$ 的拟合

**第一步：时延提取与分组**

首先基于 Gustavsen 和 Semlyen 的方法提取模态时延。对模态传播函数 $H_m$ 的各特征根幅频特性，根据目标误差（如曲线拟合目标误差）计算截断频率 $\Omega$，进而求得各模态的最小时延 $t_t$ 和真实时延 $T_T$。利用 $t_t$ 判断时延相近的模态并归为同一组，共得到 $G_N$ 个延迟组。

**第二步：迭代优化时延**

取初始迭代目标误差 $EPS = 0.25$，进入迭代流程：

1. 利用当前 $EPS$ 重新计算各组的 $t_t$ 和 $T_T$
2. 对每个延迟组，在 $[t_t, T_T]$ 区间内优化搜索，寻找使该组 Vector Fitting 误差最小的时延 $\tau$
3. 基于最优 $\tau$，对该组模态执行详细的 Vector Fitting（包括极点求解、MOR 降阶、极点精化）
4. 通过最小二乘法求解留数，此时拟合形式为：
   $$
   H_g(s) \approx \sum_{n=1}^{N} \frac{C_{n,g}}{s - a_n} \cdot e^{-s\tau_g} + D_g
   $$
5. 缩小误差阈值 $EPS = EPS / 2$，返回步骤 1 继续迭代，直至满足精度要求。

#### 无源性检验与强制

频率相关传输线模型仅适用于无源网络。向导在 Vector Fitting 完成后，内部自动执行无源性检验：

1. 构造状态空间实现：将拟合后的极点-留数模型转换为等效状态空间 $(\mathbf{A}, \mathbf{B}, \mathbf{C}, \mathbf{D})$
2. 检验导纳矩阵实部：计算 $\mathbf{Y}(j\omega)$ 的厄米特部分 $\mathbf{Y}_H = \frac{\mathbf{Y}(j\omega) + \mathbf{Y}^H(j\omega)}{2}$，检查其特征值是否均为非负
3. 定位过零点：若存在负特征值，通过求解特征矩阵的特征值定位无源性违反频段
4. 无源性强制（Passivity Enforcement）：在过零点频段对模型进行扰动修正，确保时域仿真稳定

### 数值方法参数配置

根据仿真精度和效率需求，在 **Numerical Configuration** 中设置：

| 参数 | 说明 | 推荐值 |
|------|------|--------|
| **Lagrange-N** | 行波传播时延插值阶数 | 3（三次插值） |
| **Newton-Cotes-N** | 历史项积分计算阶数 | 2（二阶 Simpson，常规推荐）；也可选 n=4 |


### 连接电气网络

将送端引脚连接至送端电气网络（电源、母线等），受端引脚连接至受端电气网络（负荷、变压器等）：

| 引脚 | 说明 |
|------|------|
| **C1** | 送端导体（Conductor） |
| **S1** | 送端护套（Sheath） |
| **A1** | 送端铠装（Armour） |
| **C2** | 受端导体（Conductor） |
| **S2** | 受端护套（Sheath） |
| **A2** | 受端铠装（Armour） |

#### 参数一致性检查：

- `N.o. Cables` 必须与引脚数量、导体层配置及导入的 `.clo` 文件严格匹配
- `External Electrical Connection `中需配置各端口连接方式，选择每条缆线含有的导体层，总导体层数量需与 `.clo` 文件中的 `N.o. conductors` 参数保持一致
- 若通过向导功能计算，需在向导的导体层配置中定义导体、护套、铠装等层结构

#### 配置监测输出

在 **Monitoring** 参数组中，将以下虚拟引脚连接至示波器元件，运行仿真并观察电流波形：

| 监测引脚 | 说明 |
|----------|------|
| **Cable Current Vector (Sending Terminal)** | 送端缆线电流向量 |
| **Cable Current Vector (Receiving Terminal)** | 受端缆线电流向量 |
| **All Current Vector(Sending Terminal)** | 送端导体详细电流向量 |
| **All Current Vector(Receiving Terminal)** | 受端导体详细电流向量 |


## 案例

**场景描述**：建立一条 0.4kV 低压电缆线路，分析开关操作或短路故障引起的电缆系统暂态响应。

**建模步骤**：

1. 在 CloudPSS 添加频率相关传输线元件，通过向导功能配置电缆参数：
   - 线缆距离：根据实际线路长度设置
   - 大地电阻率：根据敷设环境设置（如 100 Ω·m）
   - 基准频率：50 Hz
   - 大地相对磁导率：1.0
   - 设置 Yc 最大极点数量：20，H 最大极点数量：40
   - 设置分析频率上限、下限及频率点数
   - 配置导体层结构（导体、绝缘层，视情况添加屏蔽层）
2. 执行向导计算，自动生成 $Y_c$ 和 $H$ 拟合数据
3. 在参数设置中：
   - 设置 `N.o. Cables` （根据导体层结构确定，单芯无屏蔽时 N.o. Cables = 1）
   - 在 `External Electrical Connection` 中配置各层连接方式
   - 设置 `Lagrange-N = 3`，`Newton-Cotes-N = 2`
4. 在送端（**C1、S1...**）连接等效电源和开关，受端（**C2、S2...**）连接负荷
5. 设置开关操作或故障条件，监测电缆两端电压波形

仿真测试模型如下图所示：

  ![频率相关传输线仿真模型图](./Case_FD_Line.png "频率相关传输线仿真模型图")

Yc及H参数设定如下图所示：

  ![Yc及H参数设定图](./Clo_FD_Line.png "Yc及H参数设定图")

 开关动作后观测开关两端的电压差波形如下图所示：

  ![频率相关传输线仿真结果图](./CaseResult_FD_Line.png "频率相关传输线仿真结果图")

## 常见问题

### Q1：通过向导功能计算与 PSCAD 导入有什么区别？如何选择？

| 对比项 | 通过向导功能计算 | PSCAD 导入 |
|--------|-------------|-----------|
| 使用场景 | 无 PSCAD 环境或希望一站式建模 | 已有 PSCAD 电缆模型 |
| 输入 | 线缆物理参数 + 导体层配置 + 频域拟合参数 | `.clo` 文件 |
| 内部计算 | CloudPSS 自动执行参数计算及拟合 | 依赖 PSCAD 预先计算 |
| 灵活性 | 可直接调整拟合参数、极点数、权重 | 仅使用 PSCAD 预设结果 |
| 精度 | 可控（通过目标误差、迭代次数、权重） | 取决于 PSCAD 配置 |

**建议**：优先使用向导功能计算；若已有成熟的 PSCAD 电缆模型，可选择导入以复用参数。

### Q2：通过向导功能计算时如何设置合适的极点数与权重？

- Yc 最大极点数量：通常取 20（偶数），可覆盖 50 Hz ~ 1 MHz 频段
- H 最大极点数量：通常大于 Yc，与时延组数相关，建议初始取 40 ~ 60
- 权重设置：若低频段拟合偏差大，增大 Yc/H 低频权重；若高频段偏差大，增大高频权重
- 允许误差与目标误差：若拟合不收敛，可适当放宽允许误差或增加迭代次数

### Q3：clo 文件导入失败或报错怎么办？

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| 文件格式错误 | 文件不是 PSCAD 标准格式 | 确认使用 PSCAD 4.6 及以上版本生成的文件 |
| 导体数量不匹配 | N.o. Cables 与文件不一致 | 检查文件中的导体数量，修改 N.o. Cables 参数 |
| 数据缺失 | 文件损坏或求解失败 | 在 PSCAD 中重新执行 Solve Constants |

### Q4：Lagrange-N 和 Newton-Cotes-N 如何选择？

**Lagrange-N**：

- `N=1`：线性插值，计算最快，精度较低，适用于短线路或低频分析
- `N=3`：三次插值，平衡精度和效率，**推荐常规使用**
- `N=5/N=7`：更高阶插值，适用于长线路或高频暂态分析，计算量较大

**Newton-Cotes-N**：

- `N=1`：一般情况为梯形积分方法，CDA采用后向欧拉法，稳定性好
- `N=2`：一般情况为Simpson积分方法，CDA采用梯形法，精度较高，**推荐常规使用**
- `N=4`：一般情况为Cotes积分方法，CDA采用Simpson积分法，适用于对精度要求极高的场景

### Q5：仿真出现数值不稳定怎么办？

1. 检查仿真步长是否小于线路时间延迟
2. 尝试降低 `Lagrange-N` 的阶数

### Q6：CloudPSS 的相域模型与 PSCAD 的模域模型有什么区别？

参见本文 [相域直接建模原理](#相域直接建模原理) 中的对比表格。

---

## 参考文献

1. PSCAD/EMTDC Application Guide, Manitoba Hydro International Ltd.
2. J. R. Marti, "Accurate Modelling of Frequency-Dependent Transmission Lines in Electromagnetic Transient Simulations," *IEEE Transactions on Power Apparatus and Systems*, Vol. PAS-101, No. 1, Jan. 1982.
3. A. Morched, B. Gustavsen, M. Tartibi, "A Universal Model for Accurate Calculation of Electromagnetic Transients on Overhead Lines and Underground Cables," *IEEE Transactions on Power Delivery*, Vol. 14, No. 3, July 1999.
4. S. A. Schelkunoff, "The Electromagnetic Theory of Coaxial Transmission Lines and Cylindrical Shields," *Bell System Technical Journal*, vol. 13, no. 4, pp. 532–579, Oct. 1934.
5. L. M. Wedepohl and D. J. Wilcox, "Transient analysis of underground power-transmission systems. System-model and wave-propagation characteristics," *Proc. Inst. Electr. Eng. UK*, vol. 120, no. 2, p. 253, 1973.
6. B. Gustavsen and A. Semlyen, "Rational approximation of frequency domain responses by vector fitting," *IEEE Trans. Power Delivery*, vol. 14, no. 3, pp. 1052–1061, Jul. 1999.
7. B. Gustavsen and A. Semlyen, "Simulation of transmission line transients using vector fitting and modal decomposition," *IEEE Trans. Power Delivery*.
8. A. I. Chrysochos, T. A. Papadopoulos, and G. K. Papagiannis, "Robust Calculation of Frequency-Dependent Transmission-Line Transformation Matrices Using the Levenberg--Marquardt Method," *IEEE Trans. Power Delivery*, vol. 29, no. 4, pp. 1621–1629, Aug. 2014.
9. O. Saad, G. Gaba and M. Giroux, "A closed-form approximation for ground return impedance of underground cables," *IEEE Trans. Power Delivery*, vol. 11, no. 3, pp. 1536-1545, July 1996.