---
title: 'openEuler 社区亮相 2026 中国 RISC-V 峰会：展示 RVA23 原生适配新进'
date: '2026-11-03'
category: news
tags:
  - openEuler
banner: 'img/news/20261103-openEuler-RISC-V-2026/banner.jpg'
author: 'openEuler'
summary: 'openEuler RISC-V SIG 参加本次峰会，通过展台演示与海报展示，与参会厂商、开发者及爱好者分享 openEuler 在 RISC-V 平台上的适配实践，交流系统支持现状及后续发展方向。'
---

2026 年 10 月 18 日至 20 日，第六届 RISC-V 中国峰会在深圳会展中心（福田）举行。OpenAtom openEuler（简称"openEuler"或"开源欧拉"）RISC-V SIG 参加本次峰会，通过展台演示与海报展示，与参会厂商、开发者及爱好者分享 openEuler 在 RISC-V 平台上的适配实践，交流系统支持现状及后续发展方向。

## 真机演示

峰会期间，RISC-V SIG Maintainer 周嘉诚在展台演示了 openEuler 在 RVA23 原生硬件平台上的运行情况。演示环境采用 SpacemiT K3 平台，搭配 RX550 显卡，运行 openEuler 24.03 LTS SP4 UEFI 系统，展示图形桌面和应用运行效果。

现场还演示了开源赛车游戏 SuperTuxKart，并邀请参会者亲自操作体验。周嘉诚结合演示内容，与参会者就 RISC-V 指令集支持、硬件平台适配等话题展开交流。

![RISC-V SIG Maintainer 周嘉诚向参会者介绍 openEuler 真机演示环境](assets/img02.jpg)

## 海报展示

本次海报以"面向 RVA23 新基线与 RISC-V 标准服务器系统：openEuler on RISC-V 进展与计划"为主题，从架构策略、基础软件适配、平台验证和版本规划等方面，介绍社区面向 RISC-V 服务器生态的工作。

### 完善软件基线，拓展硬件支持

围绕 RVA23 指令集基线与 RISC-V 服务器平台规范，openEuler 持续推进内核、工具链和基础软件适配。内核侧通过 RVCK 维护 RISC-V 架构相关大量公共修改，完善虚拟化、IOMMU、硬件能力探测及可靠性等基础能力；用户态软件以 RVA23 必选扩展为默认构建基线，并围绕工具链、语言运行环境和基础库开展大量适配与优化。

这些工作已逐步汇入 openEuler 24.03 LTS 系列发布版本。自 SP3 起，社区面向 RVA23 提供 UEFI ISO、QEMU 镜像等发布件，支持硬件部署与虚拟环境验证。SP4 进一步新增对 SpacemiT V100、蓝芯算力 LX500 等服务器平台的基础支持，并拓展 SpacemiT CoM260 K3 开发板适配，为系统部署和应用验证提供更多硬件选择。

### 开展香山 FPGA 硅前验证

除原生硬件适配外，openEuler 还适配了香山昆明湖 RVA23 单核、双核 FPGA 环境，参与芯片流片前的软硬件协同验证。

验证范围涵盖 Web 服务、数据库、大数据组件、数值计算库，以及多种编程语言和运行环境。通过在 FPGA 环境中运行操作系统与典型服务器负载，社区与硬件团队共同开展兼容性验证，为后续平台调试和系统适配提供依据。

### 推进版本演进，兼顾既有设备维护

后续，社区计划在 openEuler 24.03 LTS 系列后续版本、28.03 LTS 系列及其间的创新版本中，持续推进对符合 RISC-V 服务器平台规范设备的支持。

面向旧设备及尚不满足 RVA23 基线要求的设备，社区计划在 2026—2027 年基于 24.03 LTS 系列每年推出至少一个 RVA20 版本，并提供安全更新。本次展示的完整技术进展与版本规划见下方海报。

![openEuler on RISC-V 进展与计划海报](assets/img03.png)

## 联系我们

对 OERV 工作感兴趣的伙伴们可以加入 openEuler on RISC-V 社区开发群，获取更多即时信息。OERV 团队长期招收全职/兼职/实习生，欢迎投递简历至邮箱 <wangjingwei@iscas.ac.cn>

## 相关链接

| 渠道 | 地址 |
| --- | --- |
| AtomGit 协作主页 | <https://atomgit.com/openeuler/RISC-V> |
| OERV 工作中心 | <https://github.com/openeuler-riscv> |
| 邮件列表 | <riscv@openeuler.org> |
| Discord 邀请链接 | <https://discord.gg/drG6qUsRc4> |

---

原文链接：<https://mp.weixin.qq.com/s/5tLKYpR4L0gjbJS0f53C_w>
