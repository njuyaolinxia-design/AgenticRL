// Distances are in the river illustration's viewBox. A failed move returns to
// the last safe position so a learner can retry just the current stroke.
export const crossings = [
  {
    position: [320, 226],
    clue: '左边水浅，前方有礁石，右边水深。要绕过礁石，第一桨往哪划？',
    choices: [
      {text: '向左划', target: [180, 160], miss: '左边是浅滩，船搁浅了。找水深的航道。'},
      {text: '直行', target: [320, 166], miss: '船头撞上礁石了。看看哪边能绕过去。'},
      {text: '向右绕行', target: [465, 153]},
    ],
  },
  {
    position: [465, 153],
    clue: '左前方有渡口，前方有渔网，右边是山壁。第二桨呢？',
    choices: [
      {text: '向左靠岸', target: [320, 90]},
      {text: '直行', target: [465, 97], miss: '船桨被渔网缠住了。找一找亭子下的木栈桥。'},
      {text: '向右划', target: [573, 111], miss: '山壁挡住了去路。往有渡口的一侧划。'},
    ],
  },
  {position: [320, 90], clue: '船靠岸了！回头看看，两桨分别得了几分？'},
];

export const tags = ['观察', '动作', '奖励'];
export const logbook = [
  {text: '向右绕行', tag: '动作', hint: '“向右绕行”是你给船下的指令。你做了什么选择？'},
  {text: '得 0 分', tag: '奖励', hint: '0 分也是环境给这一桨的评分。哪一类专门记得分？'},
  {text: '前方有礁石', tag: '观察', hint: '还没划桨就看见了礁石。眼前的情况应该记在哪一类？'},
];

export function checkLogbook(labels) {
  const wrong = logbook.findIndex(({tag}, i) => labels[i] !== tag);
  return wrong === -1
    ? {ok: true, feedback: '看到礁石（观察），决定绕行（动作），得了 0 分（奖励）。你刚记下了强化学习的一步。'}
    : {ok: false, retry: wrong, feedback: '看第 ' + (wrong+1) + ' 行。' + logbook[wrong].hint + ' 其他行的选择已保留。'};
}

export const testLog = [
  {text: 'AI 启动测试', ok: false, feedback: '启动测试是 AI 主动发出的指令，和你选择向右划一样，属于动作。找一找工具回了什么。'},
  {text: '测试返回 2 个错误', ok: true, feedback: '2 是工具报出的错误数，是新的观察。AI 可以据此检查代码，交卷后给的分数才是奖励。'},
  {text: '交卷得 0 分', ok: false, feedback: '交卷后的 0 分是奖励。回到交卷前，测试工具告诉了 AI 什么？'},
];
