import React, {useState} from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useCoaching} from '../academy/coach/useCoaching';
import {infraGuide} from '../academy/coach/infra';
import {Options, slider} from '../academy/StudyTools';
import {kvMiB, modelGB} from '../academy/budget';
import './MemoryLedger.css';

const capacity = 24;
const model = modelGB(7, 1, 0);
const inferenceActivations = 1;
const fmt = n => Number(n.toFixed(2));
const defaults = {mode:'inference', requests:8, tokens:2048, activations:6};

export default function MemoryLedger() {
  useBrokenLinks().collectAnchor('lab');
  const [settings, setSettings] = useState(defaults);
  const {mode, requests, tokens, activations} = settings;
  const change = key => value => setSettings(previous => ({...previous, [key]:value}));
  const training = mode === 'training';
  // The inference lesson measures pages in MiB. Convert to decimal GB once,
  // and keep the unrounded number for both the limit and the capacity check.
  const requestMiB = kvMiB(1, tokens, 8, 16).total;
  const perRequest = requestMiB * 2**20 / 1e9;
  const limit = Math.floor((capacity - model.weights - inferenceActivations) / perRequest);
  const parts = [
    ['参数', model.weights],
    ['梯度', training ? model.gradients : 0],
    ['优化器与主权重', training ? model.optimizer : 0],
    ['激活值', training ? activations : inferenceActivations],
    ['KV Cache', training ? 0 : perRequest * requests],
  ];
  const total = parts.reduce((sum, [,size]) => sum + size, 0);
  const scale = Math.max(total, capacity);
  const over = total > capacity;
  const {coach,mark}=useCoaching('memory',[!training && over, training],
    {training,requests,tokens,activations,total,limit,requestMiB,capacity,fixed:model.total},infraGuide);

  return <section className="memory-ledger" id="lab" data-mode={mode} aria-label="单卡显存账本">
    <div className="ml-head">
      <b>7B 模型 · 单卡预算 {capacity} GB</b>
      <button type="button" onClick={() => setSettings(defaults)}>恢复初值</button>
    </div>
    {coach}
    <Options label="选择工作" value={mode} set={change('mode')}
      values={[['inference', '推理'], ['training', '训练']]}/>
    <div className="ml-note">推理是让模型答题，训练是用答案改进模型。先在推理时增加同时答题的数量，再切到训练，对比两种工作分别要占多少显存。</div>
    {training ? <>
      {slider('预留给激活值的空间', activations, change('activations'), 1, 12, ' GB')}
      <div className="ml-note">这里为全部梯度留好空间。只改激活值，另外三笔会变吗？</div>
    </> : <>
      {slider('同时回答的请求数', requests, change('requests'), 1, 72, ' 条')}
      <div className="ml-length"><span>每条已缓存的词元数</span>
        <Options label="每条已缓存的词元数" value={tokens} set={change('tokens')}
          values={[1024,2048,4096].map(t => [t, String(t)])}/>
      </div>
      <div className="ml-note">每条缓存占 {requestMiB} MiB。推理时给激活值固定留 {inferenceActivations} GB。</div>
    </>}
    <div className="ml-result" role="status" aria-atomic="true" data-over={over}>
      <span>合计 <b>{fmt(total)} GB</b></span>
      <strong>{over ? '超出' : '还剩'} {fmt(Math.abs(total-capacity))} GB</strong>
    </div>
    <div className="ml-bar" aria-hidden="true">
      {parts.map(([name, size]) => <span key={name} style={{width:size/scale*100+'%'}}/>)}
      {over && <i style={{left:capacity/scale*100+'%'}}/>}
    </div>
    <div className="ml-breakdown">{parts.map(([name, size]) =>
      <div key={name} data-zero={size===0}><span>{name}</span><b>{fmt(size)} GB</b></div>
    )}</div>
    {training ? <div className="ml-takeaway">
      即使先不算激活值，前三笔也要 <b>{model.total} GB</b>。单靠缩小一批样本，仍放不进 {capacity} GB。
    </div> : <div className="ml-takeaway">
      本例最多放 <b>{limit} 条</b>。多一条呢？
      <Options label="试探显存边界" value={requests} set={change('requests')}
        values={[limit,limit+1].map(n => [n, '试 '+n+' 条'])}/>
    </div>}
    {mark}
  </section>;
}
