import {queueRun} from '../simulate.js';

const incoming = 12;
const capacity = 8;
const opening = queueRun({arrivals: incoming, capacity, seconds: 10});
const backlog = opening.at(-1).pending;
export const patch = 24;
export const gateSeconds = 20;
export const guesses = [4, 40, 80];

// Round 1 starts with the actual queue left by round 0. Keep the initial
// frame so the time controls can always return to the original state.
export function millFrames(round, gate = capacity) {
  const first = {tick: 0, used: 0, pending: round === 1 ? backlog : 0};
  if (round !== 1) return [first, ...opening.slice(0, round === 2 ? 4 : opening.length)];

  const frames = [first];
  for (let tick = 1; tick <= gateSeconds; tick++) {
    const previous = frames[tick - 1];
    const waiting = previous.pending + gate;
    const consumed = Math.min(waiting, capacity);
    frames.push({tick, pending: waiting - consumed, used: previous.used + consumed});
  }
  return frames;
}

// Inclusive, one-based patch IDs. All patches are scored on arrival.
// The learner takes the oldest scored patches first, once per second.
export function batchAt(tick) {
  const {used, consumed} = opening[tick - 1];
  return {
    generatedFrom: (tick - 1) * incoming + 1,
    generatedTo: tick * incoming,
    trainedFrom: used - consumed + 1,
    trainedTo: used,
  };
}

export function millResult(round, value) {
  if (round === 0) {
    if (value === backlog) return [true, '10 秒送来 120 份，批完 80 份。每秒多 4 份，积压了 40 份。'];
    return [false, value === 4
      ? '4 份是第 1 秒攒下的。水车转了 10 秒，每秒都会再多 4 份。'
      : '80 份已经批完。看看卷架上还有多少份，试试从送来的总数里减去已批的。'];
  }
  if (round === 1) {
    const frames = millFrames(round, value);
    const {pending} = frames.at(-1);
    if (pending) return [false, value === capacity
      ? '每秒送来 8 份，也批完 8 份，队里仍有 40 份。把送来的数量调小，再看等候的份数怎么变。'
      : `还剩 ${pending} 份。把 40 份分到 20 秒里，每秒要比新送来的多批 2 份。把每秒送来的份数再调小一点。`];
    if (value < capacity - backlog / gateSeconds) {
      const clearAt = frames.find(frame => !frame.pending).tick;
      return [false, `第 ${clearAt} 秒就清空了。20 秒内只收了 ${value * gateSeconds} 份新卷，还能再调大一点。`];
    }
    return [true, '每秒进 6 份、批 8 份，积压每秒少 2 份。20 秒刚好清空，还接了 120 份新卷。'];
  }
  const {generatedTo, trainedFrom, trainedTo} = batchAt(value);
  if (generatedTo < patch) return [false, `第 ${value} 秒才生成到第 ${generatedTo} 份。往后找，先看第 24 份何时送到。`];
  if (trainedTo < patch) return [false, `第 24 份已经收到，训练只用到第 ${trainedTo} 份。再往后看一批。`];
  if (trainedFrom > patch) return [false, `这一批从第 ${trainedFrom} 份开始。第 24 份已经用过了，往前找一批。`];
  return [true, '第 2 秒收到第 13～24 份，却只用到第 16 份。第 3 秒取走第 17～24 份，第 24 份这时才参加训练。'];
}
