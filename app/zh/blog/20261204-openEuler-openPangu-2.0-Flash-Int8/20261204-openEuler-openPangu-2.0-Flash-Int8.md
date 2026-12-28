---
title: 操作指南 | 基于 openEuler 和 vLLM Ascend，教你快速上手 openPangu 2.0 Flash Int8
category: blog 
date: 2026-12-04
tags:
    - openEuler
    - vLLM Ascend
archives: 2026-12-04
author:  openEuler
summary: 本指南将帮助你使用 openEuler 和 vLLM Ascend 在昇腾上运行 openPangu-2.0-Flash-Int8。
---

openPangu-2.0-Flash 是基于昇腾 NPU 训练的大规模混合专家（MoE）模型，总参数量约 92B，每 token 仅激活约 6B 参数，预训练数据总量约 34T tokens，支持 512k 超长上下文。架构上，模型沿用高效 MLA 注意力机制，并采用 DSA+SWA 独立分层混合架构（层配比 1:2）——SWA 层负责局部窗口建模，DSA 层负责稀疏全局聚合，在保持精度的同时显著降低长序列推理的计算、显存与访存开销；同时将传统残差连接升级为 4 支流 mHC 架构以提升表征多样性与泛化能力，并引入 3 头 MTP 自投机模块，一次额外预测 3 个 token 以加速推理。后训练阶段完成快慢合一 SFT、多专项强化学习（RL）与在线蒸馏（OPD）能力合一，官方评测显示其 Thinking 模式在 AIME 2026 上取得 93.3（Avg@16）、HMMT Feb 2025 上取得 91.5、SWE-bench Verified 上取得 63.1、LiveCodeBench V6 上取得 85.1、TAU2-Bench 上取得 88.0、BrowseComp 上取得 57.0，覆盖数学推理、代码生成与智能体等场景。openPangu-2.0-Flash-Int8 是 openPangu-2.0-Flash 的 Int8 量化版本，本指南将使用该版本完成部署。

![alt text](images/1.png)

vLLM 是 PyTorch Foundation 下的开源 LLM 推理引擎，为用户和开发者提供快速、易用的 LLM 推理能力。vLLM-Ascend 提供了 vLLM 对昇腾的支持。本指南将帮助你使用 OpenAtom openEuler（简称："openEuler"或"开源欧拉"）和 vLLM Ascend 在昇腾上运行 openPangu-2.0-Flash-Int8。

---

本指南将采用内置 vLLM-Ascend 推理栈的 omniinfer 容器镜像，在 **1 台昇腾 Atlas 800 A3（64G × 16 卡）服务器** 上以单机 PD 分离（Prefill/Decode 分离）架构部署 openPangu-2.0-Flash-Int8，整体拓扑如下：

| 组件 | 容器名 | 昇腾卡 | 并行策略 | 服务端口 |
|------|--------|--------|----------|----------|
| Prefill 实例（P） | pangu-p | 1–8 卡（编号 0–7） | TP=8 | 9002 |
| Decode 实例（D） | pangu-d | 9–16 卡（编号 8–15） | 8 实例 × TP=1（DP=8） | 9101–9108 |
| omni-proxy（C） | pangu-c | 16 号起始的 4 个 CPU core | — | 9200 |

P 与 D 之间通过 LLMDataDistConnector 经机内 PCIe 传输 KV Cache（kv-parallel-size=2），并启用 MC2 通信算子与 MTP 自投机解码（--num-speculative-tokens 3，一次额外预测 3 个 token）加速推理；omni-proxy 作为对外统一入口，按 sequential 策略将请求路由至 P/D 实例。本次部署上下文长度配置为 32768。

![alt text](images/2.png)

## 步骤1：确保昇腾驱动正常安装

在拉起容器前，请先确保昇腾驱动已经正常安装，可使用 `npu-smi info` 命令进行查看，正常情况下应能看到 16 张 Atlas A3 卡及其驱动版本信息。

## 步骤2：下载模型权重

**openPangu-2.0-Flash-Int8：**

https://modelscope.cn/models/openpangu/openPangu-2.0-Flash-Int8

权重约 104 GB，下载到宿主机模型目录（本指南以 `/path/to/model` 为例，步骤 4 将其挂载为容器内 `/home/models/openPangu-2.0-Flash-Int8`，与启动脚本中的 `MODEL_PATH` 一致）：

```bash
pip install -U modelscope
modelscope download --model openpangu/openPangu-2.0-Flash-Int8 \
  --local_dir /path/to/model
```

## 步骤3：准备启动脚本

在宿主机上创建脚本目录与日志目录，并导出后续步骤共用的环境变量：

```bash
export HOST_IP="<宿主机IP>"
export IFNAME="<宿主机网卡名>"                    # 例如 enp48s3u1u1c2，可通过 ip addr 查询
export SCRIPT_DIR="/home/openeuler/pd_openpangu"  # 脚本目录（可按需调整）
export LOG_DIR="/home/openeuler/pd_logs"          # 日志目录（可按需调整）
mkdir -p "$SCRIPT_DIR" "$LOG_DIR"
```

将以下两个脚本分别保存为 `$SCRIPT_DIR/run_pd.sh` 与 `$SCRIPT_DIR/run_proxy_server.sh`。

**run_pd.sh**（P/D 实例启动脚本，`p`/`prefill` 启动 Prefill 实例，`d`/`decode` 启动 Decode 实例）：

```bash
#!/bin/bash
# openPangu-2.0-Flash-Int8 same-host PD launcher.
# Usage: bash run_pd.sh {p|d}
#   p / prefill : prefill instance, devices 0-7
#   d / decode  : decode instance, devices 8-15
set -x
. ~/.bashrc 2>/dev/null || true

ROLE="${1:-}"
case "$ROLE" in
  p|P|prefill) ROLE=prefill ;;
  d|D|decode)  ROLE=decode ;;
  *)
    echo "Usage: $0 {p|d}" >&2
    exit 1
    ;;
esac

# Patch start_api_servers.py to honor a device offset (same-host P/D on disjoint cards)
python3 - <<'PY'
p = '/workspace/omniinfer/tools/scripts/start_api_servers.py'
s = open(p).read()
old = 'env["ASCEND_RT_VISIBLE_DEVICES"] = ",".join(map(str, range(rank*tp*pp, (rank+1)*tp*pp)))'
new = ('_off=int(os.environ.get("ASCEND_DEV_OFFSET","0"))\n'
       '        env["ASCEND_RT_VISIBLE_DEVICES"] = ",".join(map(str, range(_off+rank*tp*pp, _off+(rank+1)*tp*pp)))')
if old in s:
    open(p, 'w').write(s.replace(old, new))
    print('PATCHED')
else:
    print('PATCH_PATTERN_NOT_FOUND')
PY

# ---- Common environment variables ----
export HCCL_CONNECT_TIMEOUT=1800
export HCCL_EXEC_TIMEOUT=1800
export HCCL_OP_RETRY_ENABLE="L0:0,L1:0,L2:0"
export ASCEND_GLOBAL_LOG_LEVEL=3

export OMNI_REUSE_PREFILLED_TOKENS=1
export OMNI_SKIP_DECODE_TOKENIZE=1
export VLLM_MQ_MAX_CHUNK_BYTES_MB=100

export VLLM_PLUGINS="omni-npu,omni_npu_patches,omni_custom_models"
export HYBRID_ATTN_GROUP_SIZE=17
export OMNI_NPU_PATCHES_DIR="pangu_v2_hybrid, pangu_v2_moe"
export OMNI_NPU_VLLM_PATCHES="ALL"
export PANGU_TOOL_CALL_ENDS_THINKING=1
export TORCH_COMPILE_DISABLE=1
# Same-host PD: HCCL intra-PCIE IPC needs 2MB-aligned KV cache; expandable_segments breaks it
export PYTORCH_NPU_ALLOC_CONF=expandable_segments:False
unset https_proxy http_proxy proxy

# ---- Common configuration ----
MODEL_PATH=/home/models/openPangu-2.0-Flash-Int8
SERVED_MODEL_NAME=openPangu-2.0-Flash
HOST_IP="${HOST_IP:?please export HOST_IP}"
IFNAME="${IFNAME:?please export IFNAME}"
MAX_MODEL_LEN=32768
PREFILL_POD_NUM=1
KV_PARALLEL_SIZE=2
VLLM_ENABLE_MC2=1
REASONING_CONFIG='{"reasoning_start_str":" thinking","reasoning_end_str":" response"}'

if [ "$ROLE" = "prefill" ]; then
  # ---- Prefill-specific environment variables ----
  export HCCL_BUFFSIZE=100
  export HCCL_OP_EXPANSION_MODE="AIV"
  export HCCL_IF_BASE_PORT=60000
  export TASK_QUEUE_ENABLE=2
  export CUSTOM_MODEL_CONFIG_PATH="low_latency/openpangu_v2/pangu_v2_moe_bf16_a3_92B_xp1d_p_open.json"
  export ASCEND_DEV_OFFSET=0

  MASTER_PORT=8503
  API_PORT=9001
  GPU_UTIL=0.85
  LOG_DIR=/pd_logs/p

  EXTRA_ARGS="--no-disable-hybrid-kv-cache-manager --max-num-batched-tokens 32768 --enable-expert-parallel --max-num-seqs 12 --enable-prefix-caching --enable-chunked-prefill --dtype bfloat16 --enforce-eager --reasoning-parser pangu --enable-auto-tool-choice --tool-call-parser pangu --kv-cache-dtype li_int8_ds_mla --enable-lopt --lopt-pool-size 16 --lopt-chunk-size 4096"
  EXTRA_ARGS="${EXTRA_ARGS} --reasoning-config ${REASONING_CONFIG} --distributed-executor-backend mp"

  ROLE_ARGS=(
    --role "prefill"
    --kv-role "kv_producer"
    --tp 8
    --ascend-rt-visible-devices "0,1,2,3,4,5,6,7"
    --kv-rank 0
    --kv-engine-id 0
    --vllm-llmdatadist-zmq-port 5568
  )
else
  # ---- Decode-specific environment variables ----
  export HCCL_BUFFSIZE=1200
  export HCCL_OP_EXPANSION_MODE="AI_CPU"
  export HCCL_IF_BASE_PORT=61000
  export OMNI_NPU_USE_DEVICE_COMM_A2A=1
  export ENABLE_DP_LB=false
  export VLLM_DATA_PARALLEL_EXTERNAL_LB=false
  export CUSTOM_MODEL_CONFIG_PATH="low_latency/openpangu_v2/pangu_v2_moe_bf16_a3_92B_xp1d_d_open.json"
  export VLLM_CACHE_ROOT='./graph_cache'
  export VLLM_TORCH_PROFILER_WITH_PROFILE_MEMORY=False
  export VLLM_TORCH_PROFILER_WITH_STACK=False
  export VLLM_TORCH_PROFILER_WITH_FLOPS=False
  export TASK_QUEUE_ENABLE=1
  export ASCEND_DEV_OFFSET=8

  MASTER_PORT=8504
  API_PORT=9101
  NUM_SERVERS=8
  NUM_DP=8
  SERVER_OFFSET=0
  GPU_UTIL=0.82
  LOG_DIR=/pd_logs/d

  EXTRA_ARGS='--no-disable-hybrid-kv-cache-manager --enable-expert-parallel --disable-log-requests --max-num-seqs 3 --enable-chunked-prefill --max-num-batched-tokens 2048 --enable-prefix-caching --distributed-executor-backend mp --dtype bfloat16 --compilation-config {"cudagraph_mode":"FULL_DECODE_ONLY","cudagraph_capture_sizes":[4,8,12]} --reasoning-parser pangu --enable-auto-tool-choice --tool-call-parser pangu --kv-cache-dtype li_int8_ds_mla --enable-lopt --lopt-pool-size 16 --lopt-chunk-size 4096'
  EXTRA_ARGS="${EXTRA_ARGS} --reasoning-config ${REASONING_CONFIG}"

  ROLE_ARGS=(
    --num-servers ${NUM_SERVERS}
    --num-dp ${NUM_DP}
    --server-offset ${SERVER_OFFSET}
    --role "decode"
    --kv-role "kv_consumer"
    --tp 1
    --kv-rank ${PREFILL_POD_NUM}
    --kv-engine-id ${PREFILL_POD_NUM}
    --vllm-llmdatadist-zmq-port 5569
  )
fi

mkdir -p "$LOG_DIR"
cd /workspace/omniinfer/tools/scripts

bash pd_run.sh \
  --additional-config '{"enable_low_latency": true}' \
  --local-decode-server-ip-list "$HOST_IP" \
  --global-decode-server-ip-list "$HOST_IP" \
  --prefill-pod-num ${PREFILL_POD_NUM} \
  --gloo-socket-ifname ${IFNAME} \
  --tp-socket-ifname ${IFNAME} \
  --model-path ${MODEL_PATH} \
  --served-model-name ${SERVED_MODEL_NAME} \
  --master-ip ${HOST_IP} \
  --max-model-len ${MAX_MODEL_LEN} \
  --master-port ${MASTER_PORT} \
  --base-api-port ${API_PORT} \
  --kv-parallel-size ${KV_PARALLEL_SIZE} \
  --kv-connector LLMDataDistConnector \
  --gpu-util ${GPU_UTIL} \
  --vllm-enable-mc2 ${VLLM_ENABLE_MC2} \
  --extra-args "${EXTRA_ARGS}" \
  --hccl-buffsize "${HCCL_BUFFSIZE}" \
  --hccl-op-expansion-mode "${HCCL_OP_EXPANSION_MODE}" \
  --hcc-intra-roce-enable 0 \
  --hcc-intra-pcie-enable 1 \
  --num-speculative-tokens 3 \
  "${ROLE_ARGS[@]}" \
  --log-dir "$LOG_DIR"
```

**run_proxy_server.sh**（omni-proxy 启动脚本，监听 9200 端口）：

```bash
#!/bin/bash
# Global omni-proxy (C node) for same-host PD, listens on 9200
set -x
. ~/.bashrc 2>/dev/null || true

export PYTHONHASHSEED=1234
export TORCH_DEVICE_BACKEND_AUTOLOAD=0
unset https_proxy http_proxy proxy

HOST_IP="${HOST_IP:?please export HOST_IP}"
PREFILL_ENDPOINTS="${PREFILL_ENDPOINTS:-${HOST_IP}:9002}"
DECODE_ENDPOINTS="${DECODE_ENDPOINTS:-${HOST_IP}:9101,${HOST_IP}:9102,${HOST_IP}:9103,${HOST_IP}:9104,${HOST_IP}:9105,${HOST_IP}:9106,${HOST_IP}:9107,${HOST_IP}:9108}"

mkdir -p /pd_logs/c
cd /workspace/omniinfer/components/omni-proxy/omni_proxy/

bash omni_proxy.sh \
  --listen-port 9200 \
  --prefill-endpoints "${PREFILL_ENDPOINTS}" \
  --decode-endpoints "${DECODE_ENDPOINTS}" \
  --log-file /pd_logs/c/nginx_error.log \
  --log-level info \
  --access-log-file /pd_logs/c/nginx_access.log \
  --core-num 4 \
  --start-core-index 16 \
  --subrequest-output-buffer-size 10M \
  --prefill-pod-size 1 \
  --decode-pod-size 1 \
  --omni-proxy-pd-policy sequential \
  --omni-proxy-max-batch-num-token 100000 \
  --omni-proxy-prefill-max-num-seqs 12 \
  --omni-proxy-decode-max-num-seqs 4
```

几个要点说明：

- **卡号偏移**：单机 P/D 共用一台服务器时需要错开昇腾卡（P 用 0–7 号卡、D 用 8–15 号卡），脚本启动时会自动给容器内的 `start_api_servers.py` 打补丁，通过 `ASCEND_DEV_OFFSET` 环境变量支持卡号偏移；
- **KV Cache 传输**：P 作为 `kv_producer`、D 作为 `kv_consumer`，经 `LLMDataDistConnector` 走机内 PCIe（`--hcc-intra-pcie-enable 1`）传输，因此 `PYTORCH_NPU_ALLOC_CONF` 必须为 `expandable_segments:False`（HCCL 机内 PCIe IPC 要求 KV Cache 2MB 对齐）；
- **Decode 侧**：8 个 TP=1 实例以 DP 方式运行，开启 `FULL_DECODE_ONLY` cudagraph 捕获与 MTP 投机解码（`--num-speculative-tokens 3`）；
- **思考解析**：通过 `--reasoning-parser pangu` 与 `reasoning-config`（`thinking`/`response` 标记）输出思考过程，并支持工具调用（`--tool-call-parser pangu`）。

## 步骤4：拉起 P / D / Proxy 容器

三个组件各自运行一个容器（均为 host 网络），脚本目录挂载为容器内 `/pd_scripts`，日志目录挂载为 `/pd_logs`。先在宿主机定义镜像与模型目录：

```bash
IMG=swr.cn-east-4.myhuaweicloud.com/omni-ci/omniinfer-a3-arm:release_1.2.1.post1-202607241407-vllm
MODEL_DIR="/path/to/model"  # 宿主机 openPangu-2.0-Flash-Int8 权重目录，挂载为容器内 /home/models/openPangu-2.0-Flash-Int8
```

**启动 Prefill 实例容器（1–8 卡，编号 0–7）：**

```bash
docker run -d --name pangu-p \
  --net=host --privileged=true --shm-size=500g -u root -w /workspace \
  -e LOG_PATH=/pd_logs -e PYTHONHASHSEED=1234 \
  -e HOST_IP=$HOST_IP -e IFNAME=$IFNAME \
  --security-opt label=disable \
  --device /dev/davinci0 \
  --device /dev/davinci1 \
  --device /dev/davinci2 \
  --device /dev/davinci3 \
  --device /dev/davinci4 \
  --device /dev/davinci5 \
  --device /dev/davinci6 \
  --device /dev/davinci7 \
  --device /dev/davinci_manager \
  --device /dev/hisi_hdc \
  --device /dev/devmm_svm \
  -v $MODEL_DIR:/home/models/openPangu-2.0-Flash-Int8 \
  -v $SCRIPT_DIR:/pd_scripts \
  -v $LOG_DIR:/pd_logs \
  -v /usr/local/Ascend/driver:/usr/local/Ascend/driver \
  -v /usr/local/dcmi:/usr/local/dcmi \
  -v /usr/local/bin/npu-smi:/usr/local/bin/npu-smi \
  -v /etc/ascend_install.info:/etc/ascend_install.info \
  -v /usr/local/sbin:/usr/local/sbin \
  -v /etc/hccn.conf:/etc/hccn.conf \
  -v /usr/bin/hccn_tool:/usr/bin/hccn_tool \
  -v /usr/share/zoneinfo/Asia/Shanghai:/etc/localtime \
  --entrypoint bash $IMG -c 'bash /pd_scripts/run_pd.sh p'
```

**启动 Decode 实例容器（9–16 卡，编号 8–15）：**

```bash
docker run -d --name pangu-d \
  --net=host --privileged=true --shm-size=500g -u root -w /workspace \
  -e LOG_PATH=/pd_logs -e PYTHONHASHSEED=1234 \
  -e HOST_IP=$HOST_IP -e IFNAME=$IFNAME \
  --security-opt label=disable \
  --device /dev/davinci8 \
  --device /dev/davinci9 \
  --device /dev/davinci10 \
  --device /dev/davinci11 \
  --device /dev/davinci12 \
  --device /dev/davinci13 \
  --device /dev/davinci14 \
  --device /dev/davinci15 \
  --device /dev/davinci_manager \
  --device /dev/hisi_hdc \
  --device /dev/devmm_svm \
  -v $MODEL_DIR:/home/models/openPangu-2.0-Flash-Int8 \
  -v $SCRIPT_DIR:/pd_scripts \
  -v $LOG_DIR:/pd_logs \
  -v /usr/local/Ascend/driver:/usr/local/Ascend/driver \
  -v /usr/local/dcmi:/usr/local/dcmi \
  -v /usr/local/bin/npu-smi:/usr/local/bin/npu-smi \
  -v /etc/ascend_install.info:/etc/ascend_install.info \
  -v /usr/local/sbin:/usr/local/sbin \
  -v /etc/hccn.conf:/etc/hccn.conf \
  -v /usr/bin/hccn_tool:/usr/bin/hccn_tool \
  -v /usr/share/zoneinfo/Asia/Shanghai:/etc/localtime \
  --entrypoint bash $IMG -c 'bash /pd_scripts/run_pd.sh d'
```

**启动 Proxy 容器（对外统一入口 9200 端口）：**

```bash
docker run -d --name pangu-c \
  --net=host --privileged=true --shm-size=500g -u root -w /workspace \
  -e LOG_PATH=/pd_logs -e PYTHONHASHSEED=1234 -e PROXY_NODE_PORT=9200 \
  -e HOST_IP=$HOST_IP \
  --security-opt label=disable \
  --device /dev/davinci_manager \
  --device /dev/hisi_hdc \
  --device /dev/devmm_svm \
  -v $MODEL_DIR:/home/models/openPangu-2.0-Flash-Int8 \
  -v $SCRIPT_DIR:/pd_scripts \
  -v $LOG_DIR:/pd_logs \
  -v /usr/local/Ascend/driver:/usr/local/Ascend/driver \
  -v /usr/local/dcmi:/usr/local/dcmi \
  -v /usr/local/bin/npu-smi:/usr/local/bin/npu-smi \
  -v /etc/ascend_install.info:/etc/ascend_install.info \
  -v /usr/local/sbin:/usr/local/sbin \
  -v /etc/hccn.conf:/etc/hccn.conf \
  -v /usr/bin/hccn_tool:/usr/bin/hccn_tool \
  -v /usr/share/zoneinfo/Asia/Shanghai:/etc/localtime \
  --entrypoint bash $IMG -c 'bash /pd_scripts/run_proxy_server.sh; tail -f /dev/null'
```

说明：

- Proxy 默认按 `HOST_IP` 拼接 P/D 端点（P 为 `$HOST_IP:9002`，D 为 `$HOST_IP:9101`–`9108`），也可以通过环境变量整体覆盖：

```bash
-e PREFILL_ENDPOINTS=<P_IP>:9002 \
-e DECODE_ENDPOINTS=<D_IP>:9101,<D_IP>:9102,<D_IP>:9103,<D_IP>:9104,<D_IP>:9105,<D_IP>:9106,<D_IP>:9107,<D_IP>:9108
```

- 模型加载需要数分钟，可通过步骤 5 的日志命令观察启动进度；
- 如需在容器内手动重启某个实例，可 `docker exec -it pangu-p bash` 进入容器后执行 `bash /pd_scripts/run_pd.sh p`（D 与 Proxy 同理）。

## 步骤5：验证

待三个服务全部启动后，先做健康检查，均返回 `200` 即就绪：

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:9002/health   # P
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:9101/health   # D
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:9200/health   # Proxy
```

然后通过 Proxy 的 9200 端口发送对话请求（模型名为 `openPangu-2.0-Flash`），验证部署是否成功：

```bash
curl -sS http://127.0.0.1:9200/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "openPangu-2.0-Flash",
    "messages": [{"role": "user", "content": "你是谁？"}],
    "temperature": 0,
    "max_completion_tokens": 1024
  }' | jq '.choices[0].message'
```

正常时返回的 `message` 中会同时包含 `reasoning_content`（思考过程）与 `content`（最终回答）。排查问题时可查看各组件日志：

```bash
tail -f $LOG_DIR/p/server_0.log      # Prefill
tail -f $LOG_DIR/d/server_0.log      # Decode
tail -f $LOG_DIR/c/nginx_error.log   # Proxy
```
