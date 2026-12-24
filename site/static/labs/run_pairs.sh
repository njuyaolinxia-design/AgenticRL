#!/usr/bin/env bash
# Run check/baseline/profile/variant from the pinned verl checkout.
# Audit only reads artifacts, so it can run on another host.
set -euo pipefail
mode=${1:-}
lab=$(cd "$(dirname "$0")" && pwd)
root=$(pwd)
case "$mode" in
    audit) exec python3 "$lab/prepare_pairs.py" --audit "${2:?supply the Artifacts directory}" ;;
    check|baseline|profile|variant) ;;
    *) echo "Usage: bash run_pairs.sh check|baseline|profile|variant|audit RUN" >&2; exit 2 ;;
esac
pin=c147f560992eda47e4b599f20d536b63c51d23a4
launcher=examples/grpo_trainer/run_qwen3_4b_fsdp.sh
if [[ "$(git rev-parse HEAD)" != "$pin" || ! -f "$launcher" ]]; then
    echo "Run from the verl checkout at $pin" >&2
    exit 2
fi
if [[ "$root$lab${MODEL_PATH:-}" == *[[:space:]]* ]]; then
    echo "Avoid spaces in project, data and model paths. The upstream launcher splits them." >&2
    exit 2
fi
export TRAIN_FILE="$lab/data/train.parquet" TEST_FILE="$lab/data/test.parquet"
export DEVICE=gpu INFER_BACKEND=vllm VERL_USE_UV=1 NNODES=1 NGPUS_PER_NODE=2
export TRAIN_BATCH_SIZE=8 PPO_MINI_BATCH_SIZE=8 PPO_MICRO_BATCH_SIZE_PER_GPU=1
export LOG_PROB_MICRO_BATCH_SIZE_PER_GPU=1 ROLLOUT_N=2 ROLLOUT_TP=1
export MAX_PROMPT_LENGTH=1024 MAX_RESPONSE_LENGTH=1024
export PROJECT_NAME=academy_pairs TEST_FREQ=6 SAVE_FREQ=6 TOTAL_EPOCHS=1
# Keep rollout order comparable between the two settings. Only the token
# budget changes. Checkpoints and validation happen after update six.
configure() {
    local budget=8192
    if [[ "$1" == variant ]]; then budget=4096; fi
    export EXPERIMENT_NAME="pairs_$1"
    overrides=(
        'trainer.logger=[console]' trainer.val_before_train=False
        trainer.total_training_steps=6 trainer.resume_mode=disable
        trainer.default_local_dir="$run/model" trainer.rollout_data_dir="$run/rollout"
        trainer.validation_data_dir="$run/validation"
        data.shuffle=False data.validation_shuffle=False reward.preset=gsm8k
        actor_rollout_ref.rollout.val_kwargs.n=1
        actor_rollout_ref.rollout.agent.default_agent_loop=tool_agent
        actor_rollout_ref.rollout.multi_turn.enable=True
        actor_rollout_ref.rollout.multi_turn.max_user_turns=2
        actor_rollout_ref.rollout.multi_turn.max_assistant_turns=3
        actor_rollout_ref.rollout.multi_turn.function_tool_path="$lab/arith_tool.py"
        actor_rollout_ref.rollout.multi_turn.format=hermes
        actor_rollout_ref.rollout.max_num_batched_tokens="$budget"
    )
    if [[ "$1" == profile ]]; then
        overrides+=(global_profiler.tool=nsys 'global_profiler.steps=[2]'
            actor_rollout_ref.actor.profiler.enable=True
            actor_rollout_ref.actor.profiler.all_ranks=False
            'actor_rollout_ref.actor.profiler.ranks=[0]')
    fi
}
if [[ "$mode" == check ]]; then
    grep -q 'function_tool_path:' verl/trainer/config/rollout/rollout.yaml
    grep -q 'def function_tool(' verl/experimental/agent_loop/tools/function_tool.py
    grep -q '@register("tool_agent")' verl/experimental/agent_loop/tool_agent_loop.py
    grep -q 'class RayWorkerGroup' verl/single_controller/ray/base.py
    grep -q 'def _init_resource_pool_mgr' verl/trainer/ppo/v1/trainer_base.py
    grep -q 'def _update_actor' verl/trainer/ppo/v1/trainer_base.py
    bash -n "$launcher"
    python3 "$lab/arith_tool.py" --check
    python3 "$lab/prepare_pairs.py" --check-source "$root"
    echo "verl source anchors OK"
    # Never execute the training command during preflight. Inspect the actual
    # argument vector that the committed launcher would pass to uv.
    git diff --quiet HEAD -- "$launcher" || { echo "Use the unmodified launcher" >&2; exit 2; }
    # Bash 3.2 (macOS) treats the upstream empty EXTRA array as unset.
    # Disable only nounset for the in-memory preview on legacy Bash.
    preview_flags=()
    if (( BASH_VERSINFO[0] * 10 + BASH_VERSINFO[1] < 44 )); then
        preview_flags=(-e 's/^set -xeuo pipefail$/set -xeo pipefail/')
    else
        preview_flags=(-e '')
    fi
    run="$root/preview"
    for preview in baseline profile variant; do
        configure "$preview"
        sed "${preview_flags[@]}" "$launcher" |
          PATH=/nonexistent "$BASH" --noprofile --norc -c '
            uv() { printf "%s\0" "$@"; }
            source "$@"
        ' preview /dev/stdin "${overrides[@]}" 2>/dev/null |
          python3 "$lab/prepare_pairs.py" --check-args "$preview"
    done
    exit 0
fi
if (( BASH_VERSINFO[0] * 10 + BASH_VERSINFO[1] < 44 )); then
    echo "The upstream launcher needs Bash 4.4+." >&2
    exit 2
fi
for program in uv nvidia-smi docker; do
    command -v "$program" >/dev/null || { echo "Missing $program" >&2; exit 2; }
done
if [[ "$mode" == profile ]]; then command -v nsys >/dev/null || { echo 'Missing nsys' >&2; exit 2; }; fi
test -s "$TRAIN_FILE" && test -s "$TEST_FILE" || { echo "Prepare data first" >&2; exit 2; }
python3 "$lab/arith_tool.py" --probe
run=$(mktemp -d "$root/pairs-${mode}-XXXXXXXX")
configure "$mode"
echo "Artifacts: $run"
printf '%s\n' "$mode" > "$run/mode.txt"
printf '%s\n' "$pin" > "$run/verl-revision.txt"
bash "$launcher" "${overrides[@]}" 2>&1 | tee "$run/training.log"
python3 "$lab/prepare_pairs.py" --audit "$run"
