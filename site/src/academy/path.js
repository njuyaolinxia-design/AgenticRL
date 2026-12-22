// Keep navigation metadata independent of the chapter text.
export const stages = [
  ['一次采样','把模型输出和工具返回分开记录'],
  ['反馈与组批','把四份补丁的分数变成学习信号'],
  ['队列与异步','跟着一份样本穿过排队与版本更新'],
  ['算力分配','找出让训练端等待最久的环节'],
  ['权重发布','核对每次生成真正用到的版本'],
  ['中断恢复','从完成记录和副作用判断能否重试'],
];
export const systemPath=n=>'/systems/'+n+'/';
export const lessonToSystem=[1,1,2,2,2,6];
