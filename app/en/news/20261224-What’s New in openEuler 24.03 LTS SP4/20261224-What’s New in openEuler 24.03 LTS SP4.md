---
title: 'What’s New in openEuler 24.03 LTS SP4'
date: '2026-12-24'
category: news
tags:
  - openEuler
banner: 'img/banners/20261224-What’s New in openEuler 24.03 LTS SP4.png'
author: 'openEuler'
summary: 'Inheriting native SuperPoD support from SP3, openEuler 24.03 LTS SP4 delivers a tailor-made solution for server, cloud, and AI scenarios while further enhancing system reliability and usability.'
---

> **Source:** <https://www.linux-magazine.com/Online/Features/An-Enterprise-Distro-for-Server-Cloud-and-AI/>

![alt text](1.png)

---

## An Enterprise Distro for Server, Cloud, and AI


**Author(s):** Amy Pettle

Inheriting native SuperPoD support from SP3, openEuler 24.03 LTS SP4 delivers a tailor-made solution for server, cloud, and AI scenarios while further enhancing system reliability and usability.

Designed for server, cloud, AI, and embedded systems, the enterprise-grade OpenAtom [openEuler](https://www.openeuler.org/en/) delivers an operating system (OS) that lets you “develop once and adapt to many scenarios.” openEuler features a wide range of tools for AI, edge, high-performance computing (HPC), embedded systems, and conventional server operations ([see for an overview](https://www.linux-magazine.com/Online/Features/OpenAtom-openEuler)).

openEuler 24.03 LTS SP4, released in June 2026, builds on the native UnifiedBus SuperPoD support introduced in SP3, adding major enhancements in reliability, usability, AI scheduling, kernel performance, and confidential computing.

### Native SuperPoD Support

As one of its most significant features, SP4 offers native SuperPoD support to address the increased compute demands of AI and HPC workloads.

A SuperPoD, a hardware product (i.e., Atlas 950 and TaiShan 950), is built on the UnifiedBus (UB) high-speed, interconnect protocol, which functions as a unified interconnect protocol and fabric. This UB fabric allows for an ultra-low-latency interconnection for both scaling out and up that results in flexible resource composition, large-scale pooling of compute resources, and high system availability. Using all-optical, peer-to-peer connections, the UB-powered SuperPoD can link tens of thousands of AI NPUs and memory units, which then function as a single computer.

To harness the SuperPoD’s power, an OS needs to abstract the UB devices and schedule resources across nodes. openEuler 24.03 LTS SP4 accomplishes this by providing the [UB OS Component](https://www.openeuler.org/en/projects/ub-os-component/) and [UB Service Core](https://www.openeuler.org/en/projects/ub-service-core/). The UB OS Component abstracts and decouples heterogeneous UB hardware; creates a unified memory address space; and handles device discovery, registration, configuration, error management and hotplugging. The UB Service Core provides cluster-level services (i.e., Engine, Virt, Mem, Comm, IO) over a peer-to-peer architecture and boosts application performance by 30-50 percent.

By offering native SuperPoD support, openEuler offers several advantages over other OS options. Rather than seeing the SuperPoD as several separate servers like a traditional Linux distro would, openEuler identifies the SuperPoD as one pooled machine. Because of this, openEuler schedules resource pooling of NPUs, CPUs, memory, and storage across the SuperPoD as a single entity. By taking advantage of the ultra-low-latency UB fabric natively supported by openEuler, compute can scale almost linearly with cluster size as opposed to the utilization drop-off typically found in a typical stacked server scenario. Cross-node load/store memory semantics let AI/HPC apps use the pooled hardware with little or no need for a rewrite, resulting in minimal code changes. Finally, native SuperPoD support in openEuler greatly enhances performance on the Atlas 950 and TaiShan 950 SuperPoD hardware.

SP4 includes several new enhancements to its native SuperPoD support. Building on the high-performance distributed communication via the UnifiedBus Memory Development Kit (UMDK) in SP3, SP4 adds IP over Unified Remote Memory Access (IPoURMA), which provides a standardized method for transmitting IP packets based on the UB protocol and hardware. IPoURMA replaces the Ethernet NIC on a UB network to expose the standard TCP socket API, thus integrating UB’s high-performance capabilities with the Ethernet’s broad compatibility.

Another enhancement, Remote Host-to-Device (RH2D) multi-level cache direct-pass acceleration, allows the transmission of the Key-Value (KV) Cache on a remote host to the local device through asynchronous pipelining. This can reduce the serial wait time in situations where large data blocks need to be fetched from remote nodes and written into the NPU.

Adding on to device pass-through and pooled device support for virtual machines (VMs) introduced in SP3, SP4 introduces Qemu support for NPU-card Device-to Host (D2H). UB memory sits between the guest OS driver and the host UB Memory Management Unit (UMMU), enabling transparent guest-to-host memory mapping/unmapping via a mapping driver.

SP4 improves UB reliability in three ways. First, a new UB reliability plugin intercepts events such as OOM conditions, kernel panics, power-off events, UB memory faults, and link failures and forwards them to the relevant management or recovery service before kernel processing continues. SP4 also introduces memory-pooling fault holding and notification, which works with the business fault-notification capability in shared memory scenarios, letting a business handle any faults it perceives on its own. Finally, memory-borrowing file cache fault containment in SP4 constrains pagecache placement when file sharing exists between remote and local ends thus preventing a fault in the remote pagecache from spreading to the local side.

Also new in SP4, the SuperPoD fault demarcation tool provides latency and disconnection fault demarcation for SuperPoD KV Cache and URMA communication scenarios with a problem-demarcation time of less than five minutes. This can be used as a standalone tool or integrated into an external operations and maintenance system.

### AI Innovation

SP4 adds several critical improvements for AI workloads including intelligent diagnosis and tuning, AI software package adaptation, an LLM inference optimization solution, NPU compute slicing, and second-level fast fault recovery.

**Intelligent Diagnosis:** [openEuler Intelligence](https://www.openeuler.org/en/projects/intelligence/) is a comprehensive large language model (LLM) platform built on openEuler that integrates models, knowledge bases, MCP services, agents, and workflows. As part of openEuler Intelligence, intelligent diagnosis in SP4 offers container interference detection, interference source analysis, and interference recovery recommendation generation. It combines an Intelligent Diagnosis Agent with a Known-Issue Analysis Agent that automates complete full-link diagnosis. Instead of wasting time on manual troubleshooting, this tool provides rapid support for emergency loss mitigation.

**Intelligent Tuning:** Intelligent tuning in SP4 provides OS-layer performance analysis and tuning skills along with Top-Down Microarchitecture Analysis Methodology (TMA) for automatically identifying performance bottlenecks. TMA provides quick access to key system performance metric data, analysis of system performance, and optimization recommendations.

**AI Software Package Adaptation:** To address AI search and recommendation scenarios, SP4 offers AI software package adaptation (for 30+ new packages) by proactively planning AI ecosystem software compatibility. This feature solves installation and usage problems of leading search/recommendation software on openEuler. It supports the Qwen deployment, 910B CANN and driver/OS compatibility adaptation (including software package/container release and a compatibility list), and search/recommendation software adaptation.

**XPU Turbo:** XPU Turbo, formerly sysHAX, optimizes LLM inference via inference dynamic scheduling and CPU inference acceleration. Currently, XPU Turbo supports transformer architecture models (e.g., DeepSeek, Qwen, and Llama). In these models, XPU Turbo accelerates CPU execution and can offload selected inference phases or operators between the CPU and XPU, including prefill-decode separation and, for MoE models, Attention-FFN separation.

**xSched:** xSched, a general-purpose NPU scheduling framework for small and medium-sized LLMs, has been integrated into SP4 to handle NPU compute slicing. xSched provides basic scheduling mechanisms like task preemption, time-slicing, gang scheduling, and compute bandwidth and device-memory capacity control. It also supports fair scheduling and real-time scheduling policies. xSched handles a variety of AI scheduling tasks, including solving overallocation of resources, allowing high priority inference tasks to quickly preempt low-priority tasks for training-inference co-location or online-offline co-location, and improving NPU resource utilization without compromising high-priority task performance.

**Fast Fault Recovery:** SP4 offers fast fault recovery for AI inference containers. It can reduce recovery time from minutes to seconds for hardware failures. By integrating with the Kubernetes ecosystem, it can achieve second-level timeframe (1-60 seconds) recovery of inference containers.

### Kernel Improvements

Running on Linux kernel 6.6, SP4 adds a new 64K kernel option for Arm images in addition to the default 4K kernel option. While remaining compatible with upstream community features by default, the 64K option improves OS baseline performance. In addition to this new feature, SP4 introduces several new kernel-level capabilities.

**Programmable Page Cache:** This capability enables userspace-customized filesystem caching strategies to tackle bottlenecks that occur during model loading in inference scenarios. Transparently stacked on an existing filesystem, the programmable page cache forwards filesystem page faults to userspace, which improves I/O efficiency for loading different models. ModelFS builds on the programmable page cache mechanism to support customizable filesystem caching policies, helping improve model-loading efficiency and reduce LLM inference startup time.

**Cross-Process Zero-Copy Data Transfer:** This offers efficient inter-process data transfer within a node. This transfer allows applications to map pages associated with a virtual memory address space in the source process to the virtual address space in the destination process. This innovation supports both page middle directory (PMD) big page and page table entry (PTE) small page mappings. Cross-process zero-copy data transfer ensures that the mapped destination addresses can be accessed with the same permissions as the source addresses. As a result, it prevents data duplication when moving information between memory address spaces, reducing CPU overhead and memory bandwidth consumption.

**FUSE over io_uring:** To improve userspace filesystem performance, SP4 uses FUSE over io_uring technology. In the current FUSE architecture, communication occurs in the /dev/fuse character device (the communication bridge between the OS and FUSE), leading to performance bottlenecks. These bottlenecks arise from lock contention in multithreaded environments, the lack of batch processing for I/O intensive tasks, and frequent core switches when the user program and FUSE back end run on different CPU cores. SP4 employs FUSE over io_uring concurrency to solve for these performance bottlenecks. To improve concurrency, it replaces /dev/fuse with the io_uring communication interface, while allowing the back-end FUSE service the flexibility to use either /dev/fuse or io_uring.

**Dynamic SMT:** SP4 also introduces Dynamic Simultaneous Multithreading (SMT) to improve CPU utilization. Dynamic SMT guarantees the operation of latency-sensitive (LS) tasks, while automatically throttling best-effort (BE) tasks to free up microarchitecture resources. BE tasks can resume on otherwise idle execution slots or idle cores.

**Network Enhancements:** Network multi-path Receive Packet Steering (RPS) is enhanced in SP4 to achieve multi-core CPU balancing, taking NUMA and cluster affinity into account, which reduces memory-access latency and improves network throughput performance. Additionally, sockmap acceleration of same-host TCP flows bypasses the protocol stack by connecting the send and receive queues of two sockets and redirecting packets to the peer end, reducing the packet-forwarding process and lowering latency.

**HiSock:** For Internet scenarios, the enhanced HiSock function improves performance and throughput for high-concurrency, low-latency network loads. New capabilities include local acceleration, packet parse/decapsulation logic enhancement, packet capture logic, address translation, and neighbor handling.

**NetKit Support:** SP4 adds support for eBPF kernel-level traffic governance and chained dynamic scheduling of custom multi-eBPF programs. NetKit is a lightweight virtual networking device designed as an efficient alternative to conventional veth pairs in container networking. It eliminates bottlenecks and reduces CPU overhead.

**sched_ext:** The sched_ext programmable scheduling framework, based on eBPF, allows for the dynamic loading and unloading of custom scheduling algorithms at runtime without requiring the kernel to be recompiled. This framework reduces the development cycle and lowers the threshold for schedulers, which allows for optimization in specific workloads. For BPF scheduler malfunctions, sched_ext features a built-in safety mechanism that automatically switches back to the system’s default scheduler to avoid system hang-ups and other irregularities.

**Cgroup v2:** SP4 enhances cgroup v2 with asynchronous cgroup-level memory reclamation, reducing performance loss and jitter caused by synchronous reclamation during short-lived memory-pressure spikes.

### Security Upgrades

Confidential computing and security see major upgrades in SP4 with enhanced Arm Confidential Compute Architecture (CCA), Kunpeng virtCCA, Hygon architecture security, and GTA remote attestation and resource distribution.

**Enhanced CCA:** In confidential-computing scenarios, SP4's enhanced CCA now supports PCIPC-protected PCIe and device pass-through into the Realm domain, eliminating intermediate data copies to guarantee confidentiality of the device data link.

**Enhanced Kunpeng virtCCA:** It now supports UEFI boot and accelerates instance startup and elastic scaling via parallel hardware initialization. Using the GPT partition table, it breaks the 2TB disk limit to support hundred-TB-class cloud disks for big data and AI workloads.

**Hygon Architecture Security:** Enhancements to the Hygon Crytographic Coprocessor (CCP) driver and the Linux Kernel Crypto API in SP4 provide hardware-accelerated encryption for local disks on the server and cloud disks to meet Data at Rest (DAR) security requirements. Hygon uses an authenticated encryption mode and its Authenticated Encryption with Associated Data (AEAD) capability to provide both confidentiality and integrity for transaction data, logs, and message queues. Hygon also offers Chinese cryptographic algorithm support for Kubernetes persistent volumes as well as container image-layer encryption, making Hygon a comprehensive solution for databases, financial businesses, and cloud-native environments.

**GTA Remote Attestation:** Global Trust Authority (GTA) Remote Attestation Service in SP4 now supports Huawei Kunpeng Confidential Computing CCA and the BMC DICE-based remote-attestation capability. SP4 also adds the corresponding GTA Resource Broker Service (RBS) resource-distribution service. The GTA Remote Attestation Service verifies and authenticates the runtime environment using remote attestation and then GTA RBS securely releases and distributes pre-provisioned resources (e.g., keys) into the trusted execution environment. These keys can be used for disk encryption, transmission encryption, mutual authentication, and more. Using GTA Remote Attestation Service with GTA RBS offers support for most upper-layer confidential computing application scenarios (e.g., confidential AI inference).

### Compiler and Runtime Enhancements

SP4 introduces new compiler and runtime enhancements in LLVM for openEuler, Go for openEuler, BiSheng JDK, and AI Compiler ANNC.

**LLVM for openEuler:** Based on open source LLVM software, LLVM for openEuler offers a high-performance, multi-architecture compiler for compute-intensive scenarios. Three new compiler features in SP4 improve compilation-build efficiency, reduce debug info bloat, and enable the full Triton CPU support for FlagGems operators. Multi-stream parallel compilation improves the ThinLTO process by using call graph file splitting to take advantage of the Kunpeng CPU’s multi-core capabilities, shortening compilation time and improving efficiency. The new Dwarfutils enhancement reduces debug info bloat. Finally, Triton CPU now offers full support for FlagGems operators with AArch64 SVE/SME affinity.

**Go for openEuler:** IT is a cloud-native-optimized Go distribution based on open source Golang that also receives targeted updates in SP4 for cloud-native and microservice container scenarios. This compiler optimization resolves performance issues that result from insufficient native Golang capabilities in business scenarios.

**BiSheng JDK:** A downstream fork of OpenJDK that adds Kunpeng affinity instruction enhancements and optimizes VM startup speed to improve big data scenario performance.

**ANNC:** Accelerated Neural Network Compiler (ANNC), an AI compiler built into openEuler, focuses on compute graph optimization, high performance fused operators, and efficient code generation. By supporting mainstream open source inference frameworks along with multi-hardware back-end integration, ANNC improves small model inference performance for CPU recommendation.

### New for Cloud Native Scenarios

To address the difficulty of deploying, scaling, and implementing enterprise AI agents, openEuler introduces a lightweight agent sandbox runtime in SP4 that features low token consumption and full link security. By optimizing the hardware-software collaboration of image snapshots and adding remote lazy loading and layered on-demand loading, the agent sandbox shortens the agent cold start time. Additionally, SP4 uses Kunpeng SuperPoDs for shared snapshot distribution to avoid repeated pulling. Together, these two optimizations accelerate multi-sandbox startup, while balancing quick response times with the need for security assurance. By providing a secure runtime for code execution, tool invocation, workflow automation, and lightweight extensible cloud IDEs, this new sandbox allows enterprises to efficiently deploy agents at scale.

### Virtualization Updates

To reduce virtualization overhead and increase VM performance, SP4 introduces optimizations for Arm’s Generic Interrupt Controller (GIC) and virtual time (vTimer) passthrough.

SP4 enables GICv4.1 to enhance VM performance for VMs that routinely migrate between cores within the same affinity group (e.g., vCPU scheduling within an affinity group).

Designed for Arm-based systems using GICv4.1, vTimer passthrough allows virtual timer interrupts to be delivered with fewer VM exits and entries, reducing virtual timer interrupt-injection latency.

### Conclusion

You can download [openEuler 24.03 LTS SP4](https://www.openeuler.org/en/download/) from the openEuler website for your specific architecture and use case. SP4 supports AArch64, LoongArch, and x86_64 architectures and offers Server, Edge Cloud, and Cloud Computing.

With these new features and upgrades, openEuler 24.03 LTS SP4 offers a powerful OS whether you are working on a server or in the cloud. For more information about SP4, see the [openEuler Release Notes](https://docs.openeuler.org/en/docs/24.03_LTS_SP4/server/releasenotes/introduction.html).

*This article was made possible by support from openEuler by OpenAtom Foundation through [Linux New Media's Topic Subsidy Program](https://www.linuxnewmedia.com/Topic_Subsidy).*
