---
title: 灵衢 UBS Core｜MemFabric GVA 架构解析与 Mooncake 落地实践
category: blog 
date: 2026-12-26
tags:
    - openEuler
    - AUBS Core
archives: 2026-12-26
author:  openEuler
summary: MemFabric属于 UBS Core核心部件。UBS Core（UB Service Core）是灵衢超节点的集群级系统服务层 ，依托 OpenAtom openEuler（简称：“openEuler”或“开源欧拉”）社区全面开源。
---

2026 年 12 月 12 日，在昇腾开发者大会&ldquo;SGLang &times; 昇腾&rdquo;专题会场，嘉宾分享了 Mooncake 新一代传输引擎 TENT 与MemFabric **GVA（Global Virtual Address，全局虚拟地址）** 的集成实践，重点展示了 ​**Engram 共享**​、**Mooncake Store 使能**等典型场景，引发了开发者广泛关注。目前，SGLang 社区自 `v1.0.0` 起已原生支持相关能力，Mooncake 社区也计划在 `v0.3.15` 中正式发布。

无论是 ​**Engram 的跨节点共享**​，还是 ​**Mooncake Store 中 KV Cache 的跨节点复用**​，核心都在于对分布式内存的高效访问。随着大模型规模与上下文长度持续增长，单节点显存与内存容量日趋紧张，跨节点内存协同已成为刚需。但在传统分布式内存架构中，各节点地址空间相互独立，同一份数据在不同节点上的虚拟地址各不相同&mdash;&mdash;上层框架不得不维护复杂的&ldquo;节点号 + 偏移量 + 长度&rdquo;映射关系，跨节点访问不仅需要频繁转换地址，部分场景甚至要先将数据拷贝至本地才能参与计算，带来较高的开发复杂度与额外的搬运开销。

针对这一痛点， **MemFabric** 引入了 **GVA** 技术，将跨节点、跨介质（HBM / DRAM）的异构内存纳入统一的虚拟地址空间。不同节点无需再感知数据所在的物理位置，即可​**通过一致的虚拟地址直接访问共享内存**​。在此基础上，**Mooncake MemEngine** 通过集成 MemFabric GVA，将分散在各节点的内存资源组织成统一编址的共享内存池，支持基于全局地址的批量数据搬移与设备侧远端直访，让上层推理框架的分布式内存扩展更简单、更高效。

---

## 一、什么是 GVA？让分布式内存""地址即身份";

MemFabric ——作为华为计算超节点系统服务（UBS Core）中的内存池核心部件，通过全局统一编址（GVA），将分布在不同节点、不同层级的内存纳入同一个逻辑地址空间，使跨 CPU/NPU 的内存资源在逻辑上呈现为一块连续的物理资源。

GVA 本质上是一个简洁的 `uint64` 数值，具备两条核心性质：**全集群起始地址一致**，且**按 `start + i * maxSize` 线性排布、所有节点视图完全一致**。以双节点集群为例，若 Host1、Host2 各贡献 50GB HBM（起始地址 `0x280000000000`），则全集群看到的 HBM 池化范围统一为 `0x280000000000 ~ 0x281900000000`，两节点各占一半；DRAM 池紧随其后。无论数据落在哪个节点、哪类介质，它在集群中都只拥有唯一身份&mdash;&mdash;GVA。

<div>
<img src="./a62f5418-c71a-41b1-b1e5-16630e0ed68f.jpeg" width="1000" />

---

## 二、面向超大规模集群的四大核心特性

依托统一编址架构，MemFabric GVA 在工程侧构建了支撑超大规模集群池化的关键能力：

* **超大 GVA内存池支持**：单个内存池最大支持 **1024 个 Rank**，单 Rank 最高可贡献 2TB DRAM 与 64GB HBM。
* ​**节点与容量双维度动态扩展**​：在​**节点级**​，支持开启动态成员管理（`dynamicWorldSize`）与自动 Rank 分配（`autoRanking`），配合 `join / leave` 接口实现计算与存储节点的动态加入和退出；在​**容量级**​，支持单 Rank 运行时调用接口在线追加本地 HBM 或 DRAM 容量，无需销毁重建已有内存池。
* **Provider / Proxy 角色分离，契合存算分离**：贡献内存的节点按照Provider接入，不贡献本地内存的计算节点以Proxy角色接入GVA，仅参与全局读写；Proxy节点之间无需建立互联链路，大规模集群可显著减少冗余建链开销。
* **多协议混合路由与硬件加速**：按拓扑匹配最优协议，释放超节点硬件带宽：在同一套 GVA 视图下，支持为不同节点分组配置传输通道&mdash;&mdash;超节点内走 DEVICE_SDMA 高速直访，跨节点自动切换至 DEVICE_RDMA 或 DEVICE_URMA。

---

## 三、生态落地：MemFabric GVA 在 Mooncake MemEngine中的应用

Mooncake MemEngine 结合 MemFabric，通过全局虚拟地址（GVA）将不同节点的 DRAM 和 HBM 组织成共享内存池，各 Rank 采用一致的地址窗口布局。

以 4 个 Rank 共享一张 64 GiB 的只读 Engram 表为例，推理框架可将表按行均分，由 Rank 0 和 Rank 1 各存储 32 GiB，供 4 个 Rank 共同查询。相比每个 Rank 各存一份完整副本，**表数据的总内存占用从 256 GiB 降至 64 GiB**。查表时，框架根据行号确定分片所在的 Rank 和表项在窗口内的字节偏移，MemEngine 可将目标表项的 GVA 转换为本地 NPU Kernel 可直接访问的设备地址。

```cpp
// 1. 创建引擎并加入内存池，省略配置和状态检查
std::unique_ptr<mooncake::MemoryEngine> engine;
mooncake::MemoryEngine::Create(config, engine);
engine->Join();

// 2. 获取目标 Rank 的 DRAM 窗口基址，按窗口内字节偏移定位表项
void* base = nullptr;
engine->GetGvaByRank(rank, mooncake::MemoryEngineMemType::HOST, &base);
auto* rowGva = static_cast<std::uint8_t*>(base) + offset;

// 3. 在 DEVICE_SDMA 模式下，获取本地 NPU Kernel 可直访的设备地址
void* rowDeviceVa = nullptr;
engine->GetDeviceVa(rowGva, &rowDeviceVa);
```

| 核心能力 | 对应接口 | 关键价值 |
| --- | --- | --- |
| **全局内存池构建** | `Create` | 统一管理 HBM/DRAM 地址窗口，支持各 Rank 按需贡献物理内存 |
| **集群成员管理** | `Join` / `Leave` | 支持 Rank 加入、退出及重新加入内存池 |
| **设备侧内存直访** | `GetDeviceVa` | 在 SDMA 模式下支持 NPU Kernel 直接访问已映射的内存 |
| **全局地址批量拷贝** | `BatchCopy` | 基于 GVA 同步批量搬移数据，底层自动识别拷贝方向 |
| **已有内存注册** | `RegisterMemory` / `UnregisterMemory` | 支持应用已有的 HBM/DRAM 缓冲区参与跨节点传输 |

---

## 四、结语

通过将分配、共享、直访与拷贝统一建立在&ldquo;同一个全局地址&rdquo;之上，MemFabric GVA 正在重塑分布式异构内存的使用范式&mdash;&mdash;**让跨节点内存从需要反复搬运的&ldquo;孤岛&rdquo;，真正转变为可直接寻址的&ldquo;全局资源池&rdquo;**。欢迎广大开发者关注昇腾 MemFabric 与 Mooncake 社区，共同探索超大规模集群内存池化的更多可能。

### 相关社区

Mooncake社区：<https://github.com/kvcache-ai/Mooncake>

MemFabric社区：<https://gitcode.com/Ascend/memfabric_hybrid>

MemFabric属于 UBS Core核心部件。UBS Core（UB Service Core）是灵衢超节点的集群级系统服务层 ，依托 OpenAtom openEuler（简称：“openEuler”或“开源欧拉”）社区全面开源。作为灵衢系统高阶服务，其立足 openEuler 构筑超节点系统软件生态，提供内存、IO、通信及虚拟化基础服务，支持 Scale-Up 编程模式，使能云大数存与 AI 训推性能提升。

openEuler UB Service Core 项目地址：
<https://www.openeuler.org/zh/projects/ub-service-core/>

