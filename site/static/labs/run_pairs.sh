#!/usr/bin/env bash
# Run from the pinned verl checkout. Pass check, baseline, profile or variant.
set -euo pipefail
mode=$1
lab=$(cd "$(dirname "$0")" && pwd)
root=$(pwd)
if [[ "$(git rev-parse HEAD)" != c147f560992eda47e4b599f20d536b63c51d23a4 ]]; then
  echo "Use the c147f56 checkout for this exercise" >&2
  exit 2
fi
launcher=examples/grpo_trainer/run_qwen3_4b_fsdp.sh
grep -q 'function_tool_path:' verl/trainer/config/rollout/rollout.yaml
grep -q 'def function_tool(' verl/experimental/agent_loop/tools/function_tool.py
grep -q '@register("tool_agent")' verl/experimental/agent_loop/tool_agent_loop.py
grep -q 'class RayWorkerGroup' verl/single_controller/ray/base.py
grep -q 'def _init_resource_pool_mgr' verl/trainer/ppo/v1/trainer_base.py
grep -q 'def _update_actor' verl/trainer/ppo/v1/trainer_base.py
bash -n "$launcher"
if [[ "$mode" == check ]]; then
  python3 "$lab/arith_tool.py" --check
  python3 "$lab/prepare_pairs.py"
  echo "verl source anchors OK"
  exit 0
fi
extra=()
budget=8192
case "$mode" in
  baseline) ;;
  profile)
    command -v nsys >/dev/null
    extra+=(global_profiler.tool=nsys 'global_profiler.steps=[2]'
            actor_rollout_ref.actor.profiler.enable=True
            actor_rollout_ref.actor.profiler.all_ranks=False
            'actor_rollout_ref.actor.profiler.ranks=[0]') ;;
  variant) budget=4096 ;;
  *) echo "Usage: bash run_pairs.sh check|baseline|profile|variant" >&2; exit 2 ;;
esac
command -v uv >/dev/null
command -v nvidia-smi >/dev/null
test -r "$lab/data/train.parquet" && test -r "$lab/data/test.parquet" || { echo "Prepare data first" >&2; exit 2; }
python3 "$lab/arith_tool.py" --probe
export TRAIN_FILE="$lab/data/train.parquet" TEST_FILE="$lab/data/test.parquet"
export DEVICE=gpu INFER_BACKEND=vllm VERL_USE_UV=1 NNODES=1 NGPUS_PER_NODE=2
export TRAIN_BATCH_SIZE=8 PPO_MINI_BATCH_SIZE=8 PPO_MICRO_BATCH_SIZE_PER_GPU=1
export LOG_PROB_MICRO_BATCH_SIZE_PER_GPU=1 ROLLOUT_N=2 ROLLOUT_TP=1
export MAX_PROMPT_LENGTH=1024 MAX_RESPONSE_LENGTH=1024
export PROJECT_NAME=academy_pairs EXPERIMENT_NAME="pairs_$mode"
export TEST_FREQ=-1 SAVE_FREQ=-1 TOTAL_EPOCHS=1
run=$(mktemp -d "$root/pairs-${mode}-XXXXXXXX")
echo "Artifacts: $run"
bash "$launcher" 'trainer.logger=[console]' trainer.val_before_train=False \
    trainer.total_training_steps=6 trainer.resume_mode=disable \
    trainer.default_local_dir="$run/model" trainer.rollout_data_dir="$run/rollout" \
    reward.preset=gsm8k \
    actor_rollout_ref.rollout.agent.default_agent_loop=tool_agent \
    actor_rollout_ref.rollout.multi_turn.enable=True \
    actor_rollout_ref.rollout.multi_turn.max_user_turns=2 \
    actor_rollout_ref.rollout.multi_turn.max_assistant_turns=3 \
    actor_rollout_ref.rollout.multi_turn.function_tool_path="$lab/arith_tool.py" \
    actor_rollout_ref.rollout.multi_turn.format=hermes \
    actor_rollout_ref.rollout.max_num_batched_tokens="$budget" \
    "${extra[@]}" 2>&1 | tee "$run/training.log"
