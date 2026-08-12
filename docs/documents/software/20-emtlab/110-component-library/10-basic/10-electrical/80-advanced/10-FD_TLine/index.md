---
title: "频率相关架空线"
description: "介绍频率相关架空线模型的基本原理、参数配置、使用方法以及工程应用。"
sidebar_position: 11
tags:
  - emtlab
  - components
  - transmission-line
  - frequency-dependent
  - overhead-line
  - advanced
---

# 频率相关架空线

## 元件定义

CloudPSS 频率相关架空线模型是电磁暂态仿真（EMT）中的高精度线路模型，基于相域（Phase Domain）直接建模方法。与常规集总参数模型（如 PI 模型）或常参数模型（如 Bergeron 模型）不同，该模型完整考虑了线路参数在宽频范围内的频率依赖性，能够描述架空输电线路以及多导体传输系统在不同频率下的电气特性变化。与传统固定参数线路模型相比，频率相关架空线额外考虑：

- 导体趋肤效应及邻近效应
- 地回路阻抗的频率依赖性
- 电感与电容的频率依赖性
- 地线（架空地线、OPGW）的电磁耦合影响
- 多相导线之间的电磁耦合

该模型适用于以下场景：

- 架空输电线路：高压交流输电暂态分析
- 电缆-架空线混合线路：新能源送出、电缆-架空线过渡段分析
- 多回架空线路：同塔双回、多回线路暂态研究
- HVDC 输电系统：架空 HVDC 线路极性反转、故障暂态等研究


## 元件说明

### 属性

CloudPSS 元件包含统一的**属性**选项，其配置方法详见 [参数卡](docs/documents/software/10-xstudio/20-simstudio/40-workbench/20-function-zone/30-design-tab/30-param-panel/index.md) 页面。

import Parameters from './_parameters.md'

<Parameters/>

### 引脚

import Pins from './_pins.md'

<Pins/>

---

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

传统频率相关线路模型（如 JMarti 模型）采用模域（Modal Domain）方法：首先通过频率相关的变换矩阵将相域参数对角化，在模域中对各模态独立进行 Vector Fitting 拟合，最后通过反变换将结果映射回相域。该方法要求线路具有对称或完全换位的几何结构，且变换矩阵在宽频范围内近似为常数矩阵；对于非对称线路（如非换位架空线、同塔双回线路），常数变换矩阵会引入误差。

CloudPSS 频率相关架空线采用相域（Phase Domain）直接建模方法，直接在相域中对特征导纳矩阵 $Y_c(\omega)$ 和传播函数矩阵 $H(\omega)$ 进行拟合，无需经过模域变换。其核心优势在于：

- 避免变换矩阵的频率依赖问题：相域拟合无需假设变换矩阵为常数，自然适用于任意几何结构的非对称线路。
- 统一处理多导体耦合：各相导线与地线之间的电磁耦合直接在矩阵层面建模，无需解耦。
- 更高的非对称线路精度：对于非换位架空线、同塔双回线路等复杂场景，相域方法避免了模域反变换带来的误差。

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

CloudPSS 频率相关架空线模型的核心特点体现在三个层面：首先，在物理机理层面，模型完整考虑了导体参数的频率依赖性，包括高频下电流向导体表面集中导致的趋肤效应、交流电阻增大以及电感变化，从而能够准确描述线路在宽频范围内的损耗特性；其次，在结构建模层面，模型支持建立完整的多导体阻抗矩阵，可同时考虑相导线、地线等多导体结构之间的电磁耦合；最后，在应用场景层面，得益于上述宽频参数建模与多导体耦合分析能力，该模型适用于快速开关过程、高频谐振、故障暂态以及 HVDC 极性反转等多种复杂暂态过程的仿真分析。

### 频域参数导入

#### 概述

CloudPSS 频率相关架空线通过导入 PSCAD 线路常数程序（LCP）生成的 `.tlo` 参数文件获取频域参数。`.tlo` 文件中包含特征导纳 $Y_c$ 和传播函数 $H$ 的拟合数据，是频率相关相域模型的核心输入数据。

PSCAD 的 LCP 接收的是原始几何参数（导线对地高度、相间距离、地线位置、导线半径、分裂数、大地电阻率等），输出的是频域中的两个核心矩阵：

- **$Y_c(\omega)$**：特征导纳矩阵
- **$H(\omega)$**：传播函数矩阵

PSCAD 内部同样执行 Vector Fitting 算法，将 $Y_c(\omega)$ 和 $H(\omega)$ 拟合成极点-留数形式。

注意：`.tlo` 文件中不包含原始的 $Z(\omega)$、$Y(\omega)$ 矩阵，也不包含互阻抗、自阻抗的原始频域数据，只包含拟合后的极点-留数参数。

#### PSCAD 建模流程

**架空线建模**

1. 在 PSCAD 中创建架空线段（Tower / Overhead Line），选择 **Frequency Dependent (Phase) Model**
2. 配置塔头几何参数：
   - 导线对地高度
   - 相间水平/垂直间距
   - 地线（架空地线）位置
3. 配置导线参数：
   - 相导线：半径、电阻率、分裂数
   - 地线：半径、电阻率
4. 配置大地参数：大地电阻率、相对磁导率
5. 求解线路常数，生成 `.tlo` 文件

**tlo 文件路径**：`PSCAD 项目文件夹 → <project_name>.gf42 → <segment_name>.tlo`

#### 导入 CloudPSS

1. 在 CloudPSS 画布中添加 **频率相关架空线** 元件
2. 选中元件进入参数配置界面
3. 在 **Yc 及 H 参数设定** 中，点击 `编辑数据`，导入 PSCAD 导出的 `.tlo` 文件
4. 填写其他参数
5. 确认 **N.o. Conductors** 参数与`.tlo`参数文件中的导体数量一致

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
| **T1** | 送端导体电气端口向量 |
| **T2** | 受端导体电气端口向量 |

**参数一致性检查**：

- `N.o. Conductors` 必须与导入的 `.tlo` 文件中的导体数量严格保持一致
- 确保向量端口的维度匹配（`N.o. Conductors` 个导体）

### 配置监测输出

在 **Monitoring** 参数组中，将以下虚拟引脚连接至示波器元件，运行仿真并观察电流波形：

| 监测引脚 | 说明 |
|----------|------|
| **Line Current Vector (Sending Terminal)** | 送端架空线电流向量 |
| **Line Current Vector (Receiving Terminal)** | 受端架空线电流向量 |

## 案例

**场景描述**：在 PSCAD 中建立一条三相架空输电线路模型，通过 CloudPSS 导入线路参数并验证其暂态响应特性。

**建模步骤**：

1. 在 PSCAD 中建立架空线路模型：
   - 添加 Transmission Line 元件，选择 Frequency Dependent (Phase) Model
   - 配置塔头几何参数：导线对地高度、相间距离、地线位置
   - 配置导线参数：导体半径、电阻率、分裂数
   - 配置大地参数：大地电阻率、相对磁导率
   - 右键画布选择 **Solve Constants**，生成 `.tlo` 文件
   - 查看 OUTPUT 页面，确认序列数据及最小时间步长要求

2. 在 CloudPSS 中导入并配置：
   - 添加 **频率相关架空线** 元件
   - 在 **Yc 及 H 参数设定** 中导入 PSCAD 导出的 `.tlo` 文件
   - 设置 `N.o. Conductors`（根据 `.tlo` 文件中的导体数量确定，如三相导线 + 地线）
   - 设置 `Lagrange-N = 3`，`Newton-Cotes-N = 2`

3. 连接电气网络：
   - 送端（**T1**）连接等效电源及串联阻抗
   - 受端（**T2**）连接变压器或负荷

4. 配置监测输出：
   - 将 **Line Current Vector (Sending Terminal)** 连接至示波器
   - 将 **Line Current Vector (Receiving Terminal)** 连接至示波器

5. 运行仿真，观察线路两端电流波形，验证线路暂态传输特性

仿真测试模型如下图所示：

![频率相关架空线仿真模型图](./Case_FD_TLine.png "频率相关架空线仿真模型图")

Yc及H参数设定如下图所示：

![Yc及H参数设定图](./Tlo_FD_TLine.png "Yc及H参数设定图")

线路电流暂态响应波形如下图所示：

![频率相关架空线仿真结果图](./CaseResult_FD_TLine.png "频率相关架空线仿真结果图")


## 常见问题

### Q1：.tlo 文件导入失败或报错怎么办？

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| 文件格式错误 | 文件不是 PSCAD 标准格式 | 确认使用 PSCAD 4.6 及以上版本生成的文件 |
| 导体数量不匹配 | N.o. Conductors 与文件不一致 | 检查文件中的导体数量，修改 N.o. Conductors 参数 |
| 数据缺失 | 文件损坏或求解失败 | 在 PSCAD 中重新执行 Solve Constants |

### Q2：Lagrange-N 和 Newton-Cotes-N 如何选择？

**Lagrange-N**：

- `N=1`：线性插值，计算最快，精度较低，适用于短线路或低频分析
- `N=3`：三次插值，平衡精度和效率，**推荐常规使用**
- `N=5/N=7`：更高阶插值，适用于长线路或高频暂态分析，计算量较大

**Newton-Cotes-N**：

- `N=1`：一般情况为梯形积分方法，CDA 采用后向欧拉法，稳定性好
- `N=2`：一般情况为 Simpson 积分方法，CDA 采用梯形法，精度较高，**推荐常规使用**
- `N=4`：一般情况为 Cotes 积分方法，CDA 采用 Simpson 积分法，适用于对精度要求极高的场景

### Q3：仿真出现数值不稳定怎么办？

1. 检查仿真步长是否小于线路时间延迟
2. 尝试降低 `Lagrange-N` 的阶数
3. 检查 PSCAD 生成的 `.tlo` 文件是否包含无源性违反（可在 PSCAD 中启用 Passivity Enforcement 后重新生成）

### Q4：CloudPSS 的相域模型与 PSCAD 的模域模型有什么区别？

参见本文 [相域直接建模原理](#相域直接建模原理) 中的对比表格。

---

## 参考文献

1. PSCAD/EMTDC Application Guide, Manitoba Hydro International Ltd.
2. J. R. Marti, "Accurate Modelling of Frequency-Dependent Transmission Lines in Electromagnetic Transient Simulations," *IEEE Transactions on Power Apparatus and Systems*, Vol. PAS-101, No. 1, Jan. 1982.
3. A. Morched, B. Gustavsen, M. Tartibi, "A Universal Model for Accurate Calculation of Electromagnetic Transients on Overhead Lines and Underground Cables," *IEEE Transactions on Power Delivery*, Vol. 14, No. 3, July 1999.
4. B. Gustavsen and A. Semlyen, "Rational approximation of frequency domain responses by vector fitting," *IEEE Trans. Power Delivery*, vol. 14, no. 3, pp. 1052–1061, Jul. 1999.
5. B. Gustavsen and A. Semlyen, "Simulation of transmission line transients using vector fitting and modal decomposition," *IEEE Trans. Power Delivery*.
6. A. I. Chrysochos, T. A. Papadopoulos, and G. K. Papagiannis, "Robust Calculation of Frequency-Dependent Transmission-Line Transformation Matrices Using the Levenberg--Marquardt Method," *IEEE Trans. Power Delivery*, vol. 29, no. 4, pp. 1621–1629, Aug. 2014.