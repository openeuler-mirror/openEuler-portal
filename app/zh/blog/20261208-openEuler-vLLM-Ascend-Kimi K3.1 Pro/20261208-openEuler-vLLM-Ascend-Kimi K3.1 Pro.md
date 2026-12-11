---
title: 操作指南 | 基于 openEuler 和 vLLM Ascend，教你快速上手 Kimi K3.1 Pro
category: blog 
date: 2026-12-08
tags:
    - openEuler
    - vLLM Ascend
archives: 2026-12-08
author:  openEuler
summary: 本指南将采用 vLLM Ascend 的容器镜像启动方式，在 **2 台昇腾 Atlas 800 A3 (64G × 16) 节点** 上运行 Kimi K3.1 Pro。
---


# 操作指南 | 基于 openEuler 和 vLLM Ascend，教你快速上手 DeepSeek V4.1 Flash

10月24日，月之暗面（Moonshot AI）正式发布并开源 Kimi K3.1 Pro。Kimi K3.1 Pro 为 3 万亿级参数的 MoE 模型，总参数量达 2.8T，每 token 仅激活约 104B 参数，基于 KDA 混合线性注意力机制（Kimi Delta Attention）与注意力残差技术构建，原生支持图文一体化理解，无需外挂视觉模块，并支持 100 万 token 超长上下文。它在 Kimi K3 基座上经覆盖数百个领域的大规模强化学习后训练，综合基准能力达到或接近最强闭源模型水平——在 Terminal-Bench 4.0 上得分 65.7%，超过 GPT-6 Astra（58.2%），与 Claude Opus 5.5（66.4%）仅微弱差距，覆盖编程、3D 创作、金融研究、长程智能体等场景。

![alt text](images/1.png)

*Kimi-K3.1-Pro 与主流前沿模型在编程、Agentic、金融等 14 项评测上的性能对比（图源：Kimi 官方发布博客）*

vLLM 是 PyTorch Foundation 下的开源 LLM 推理引擎，为用户和开发者提供快速、易用的 LLM 推理能力。vLLM-Ascend 提供了 vLLM 对昇腾的支持。本指南将帮助你使用 OpenAtom openEuler（简称：“openEuler”或“开源欧拉”）和 vLLM Ascend 在昇腾上运行Kimi K3.1 Pro。

---

本指南将采用 vLLM Ascend 的容器镜像启动方式，在 **2 台昇腾 Atlas 800 A3 (64G × 16) 节点** 上运行 Kimi K3.1 Pro。

![alt text](images/2.jpeg)

## 步骤1：确保昇腾驱动正常安装

在拉起容器前，请先确保昇腾驱动已经正常安装，可使用npu-smi info命令进行查看。

## 步骤2：下载模型权重

**Kimi-K3.1-Pro-w4a8：**

https://modelscope.cn/models/Eco-Tech/Kimi-K3.1-Pro-w4a8

## 步骤3：拉起 vLLM Ascend 容器运行环境

本次采用双机 EP + PP 的部署方式，先在双机上拉取镜像，构建容器。

```bash
export IMAGE=quay.io/ascend/vllm-ascend:kimi-k3.1-pro-a3-openeuler
export MODEL_ROOT="/data/weights"

# 拉取镜像
docker pull "$IMAGE"

# 运行容器
docker run -d -it \
  --name kimi-k31-pro-w4a8 \
  --network=host \
  --ipc=host \
  -u 0 \
  --shm-size=64g \
  --ulimit memlock=-1:-1 \
  --ulimit nofile=65535:65535 \
  --security-opt label=disable \
  --device /dev/davinci0 \
  --device /dev/davinci1 \
  --device /dev/davinci2 \
  --device /dev/davinci3 \
  --device /dev/davinci4 \
  --device /dev/davinci5 \
  --device /dev/davinci6 \
  --device /dev/davinci7 \
  --device /dev/davinci8 \
  --device /dev/davinci9 \
  --device /dev/davinci10 \
  --device /dev/davinci11 \
  --device /dev/davinci12 \
  --device /dev/davinci13 \
  --device /dev/davinci14 \
  --device /dev/davinci15 \
  --device /dev/davinci_manager \
  --device /dev/devmm_svm \
  --device /dev/hisi_hdc \
  --device /dev/infiniband \
  -v /usr/local/dcmi:/usr/local/dcmi \
  -v /usr/local/bin/npu-smi:/usr/local/bin/npu-smi \
  -v /usr/local/Ascend/driver/:/usr/local/Ascend/driver/ \
  -v /usr/local/sbin/:/usr/local/sbin/ \
  -v /etc/ascend_install.info:/etc/ascend_install.info \
  -v /etc/hccn.conf:/etc/hccn.conf \
  -v /var/log/npu:/var/log/npu \
  -v "$MODEL_ROOT:$MODEL_ROOT" \
  "$IMAGE" bash -l

# 进入容器
docker exec -it kimi-k31-pro-w4a8 bash -l
```

## 步骤4：在容器环境内部署推理服务

在双机上同时运行以下指令，注意 rank0 节点的 NODE_RANK 为 0，rank1 节点的 NODE_RANK 为 1，MASTER_ADDR 固定指向 rank0 节点 IP。

```bash
NODE_RANK=0
NODE_ADDR="<LOCAL_IP>"
MASTER_ADDR="<NODE0_IP>"
MASTER_PORT=29500
API_PORT=8000
MODEL_PATH="<YOUR_MODEL_PATH>"
NIC_NAME="<NETWORK_INTERFACE>"

export VLLM_USE_V2_MODEL_RUNNER=1
export VLLM_EXECUTE_MODEL_TIMEOUT_SECONDS=30000
export VLLM_ENGINE_READY_TIMEOUT_S=36000
export HCCL_OP_EXPANSION_MODE=AIV
export HCCL_BUFFSIZE=1024
export HCCL_CONNECT_TIMEOUT=1200
export HCCL_NPU_SOCKET_PORT_RANGE=auto
export PYTORCH_NPU_ALLOC_CONF=expandable_segments:True
export PYTHONHASHSEED=0
export OMP_NUM_THREADS=1
export OMP_PROC_BIND=false
export FLA_STABLE_DEBUG_DESC=0

export HF_HUB_OFFLINE=1
export TRANSFORMERS_OFFLINE=1
export VLLM_HOST_IP="$NODE_ADDR"
export GLOO_SOCKET_IFNAME="$NIC_NAME"
export TP_SOCKET_IFNAME="$NIC_NAME"
export ACL_OP_INIT_MODE=1

for script in /usr/local/Ascend/ascend-toolkit/set_env.sh /usr/local/Ascend/nnal/atb/set_env.sh; do
  [ -f "$script" ] && source "$script"
done

# 启动服务
vllm serve "$MODEL_PATH" \
  --served-model-name kimi-k3.1-pro \
  --host 0.0.0.0 \
  --port "$API_PORT" \
  --tensor-parallel-size 16 \
  --pipeline-parallel-size 2 \
  --distributed-executor-backend mp \
  --nnodes 2 \
  --node-rank "$NODE_RANK" \
  --master-addr "$MASTER_ADDR" \
  --master-port "$MASTER_PORT" \
  --quantization ascend \
  --trust-remote-code \
  --tokenizer-mode kimi_k3 \
  --reasoning-parser kimi_k3 \
  --tool-call-parser kimi_k3 \
  --enable-auto-tool-choice \
  --enable-expert-parallel \
  --seed 1024 \
  --max-model-len 16384 \
  --max-num-batched-tokens 8192 \
  --max-num-seqs 16 \
  --block-size 768 \
  --kv-cache-dtype int8 \
  --attention_config.indexer_kv_dtype int8 \
  --gpu-memory-utilization 0.90 \
  --enable-prefix-caching \
  --mm-encoder-tp-mode data \
  --mm-processor-cache-gb 1 \
  --skip-mm-profiling \
  --limit-mm-per-prompt '{"vision_chunk":2}' \
  --compilation-config '{"cudagraph_mode":"FULL_DECODE_ONLY"}' \
  --additional-config '{"enable_fused_mc2":0,"multistream_overlap_shared_expert":true,"enable_shared_expert_dp":false,"enable_mlapo":true}'
```

## 步骤5：验证

待服务启动后，通过curl 命令发送请求来验证是否部署成功。

```bash
curl -sS http://127.0.0.1:8000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "kimi-k3.1-pro",
    "messages": [{"role": "user", "content": "Who are you?"}],
    "temperature": 0,
    "max_completion_tokens": 1024
  }' | jq '.choices[0].message.reasoning'
```
