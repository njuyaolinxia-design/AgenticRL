// Identical uniform draws to the CPU exercise: Python Random(step), one
// stream per batch. A held-out evaluation always reuses the seed 42 draws.
const draws=[
  [0.13436424411240122,0.8474337369372327,0.763774618976614,0.2550690257394217,0.49543508709194095,0.4494910647887381,0.651592972722763,0.7887233511355132,0.0938595867742349,0.02834747652200631,0.8357651039198697,0.43276706790505337,0.762280082457942,0.0021060533511106927,0.4453871940548014,0.7215400323407826],
  [0.9560342718892494,0.9478274870593494,0.05655136772680869,0.08487199515892163,0.8354988781294496,0.7359699890685233,0.6697304014402209,0.3081364575891442,0.6059441656784624,0.6068017336408379,0.5812040171120031,0.15838287025480557,0.43066964029126864,0.39353182020537136,0.7230120812374659,0.9948195629497427],
  [0.23796462709189137,0.5442292252959519,0.36995516654807925,0.6039200385961945,0.625720304108054,0.06552885923981311,0.013167991554874137,0.83746908209646,0.25935401432800764,0.23433096104669637,0.9956448355104628,0.47026350752244794,0.8364614512743888,0.47635320869933495,0.6390681405441619,0.15061642402352393],
  [0.23604808973743452,0.1031660342307158,0.396058242610681,0.15497227080241027,0.06651509567958991,0.40159101448507484,0.9179550430877189,0.8004523514958085,0.7651626025054384,0.22192817569031764,0.5366800081748135,0.2766826434414502,0.1726645292853689,0.10618329243153013,0.2144004325789165,0.9274756314280604],
  [0.6229016948897019,0.7417869892607294,0.7951935655656966,0.9424502837770503,0.7398985747399307,0.922324996665417,0.029005228283614737,0.46562265437810535,0.9433567169983137,0.6489745531369242,0.9009004917506227,0.11320596465314436,0.46906904778216374,0.24657283261983032,0.5437608592359304,0.5739411879281008],
  [0.793340083761663,0.8219540423197268,0.4850346279309453,0.2616214829446579,0.00045171488507100843,0.6628185628837676,0.470254257064445,0.7597306350978931,0.37316037207384156,0.7701398359379902,0.27269808567197074,0.8019154831626036,0.729824832622016,0.4140064411653034,0.5383052195552769,0.6820517412886784],
  [0.6394267984578837,0.025010755222666936,0.27502931836911926,0.22321073814882275,0.7364712141640124,0.6766994874229113,0.8921795677048454,0.08693883262941615,0.4219218196852704,0.029797219438070344,0.21863797480360336,0.5053552881033624,0.026535969683863625,0.1988376506866485,0.6498844377795232,0.5449414806032167],
];
const sigmoid=z=>1/(1+Math.exp(-z));
const evaluation=p=>draws[6].filter(u=>u<p).length;
export const base={copies:2,reward:'answer'};
export const emptyRun=()=>({z:0,history:[]});

// The policy has just two actions: copy the tool result, or add one.
// With p fixed within the batch, d log p(action)/dz = copyIndicator - p.
export function train(config,stop,state=emptyRun()){
  const {copies,reward}=config;
  if(![1,2].includes(copies)||!['answer','tool'].includes(reward)||
    !Number.isInteger(stop)||stop<state.history.length||stop>6)throw Error('训练设置不合法');
  let {z}=state;
  const history=state.history.slice();
  while(history.length<stop){
    const step=history.length+1;
    const before=sigmoid(z);
    const actions=draws[step-1].slice(0,8*copies).map(value=>Number(value<before));
    const scores=actions.map(copy=>reward==='tool'?1:copy);
    let gradient=0,signal_groups=0;
    if(copies===2){
      for(let j=0;j<actions.length;j+=2){
        const mean=(scores[j]+scores[j+1])/2;
        const sd=Math.hypot(scores[j]-mean,scores[j+1]-mean);
        if(sd>0)signal_groups++;
        for(const k of [j,j+1]){
          const advantage=(scores[k]-mean)/(sd+1e-6);
          gradient+=advantage*(actions[k]-before)/actions.length;
        }
      }
    }
    z+=2*gradient;
    history.push({step,before,after:sigmoid(z),correct:actions.reduce((a,b)=>a+b,0),signal_groups,gradient});
  }
  const probability=sigmoid(z);
  return {z,history,probability,attempts:8*copies*stop,
    evaluation:{total:16,before:evaluation(.5),after:evaluation(probability)}};
}
export const reference=train(base,6);
export const pct=x=>(100*x).toFixed(2)+'%';

// Only check the deterministic part; machine timings depend on the device.
// No content from a learner's file is rendered, stored or executed.
const same=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<1e-6;
export function checkReport(report){
  if(report?.schema!=='shanhe.pairs.v1')return '请选取 verl_project.py 生成的 report.json。存档 checkpoint.json 不能代替实验报告。';
  if(report.steps!==6||report.attempts!==96)return '需要完整的 6 步、96 次尝试。如果停在第 3 步，请先恢复训练。';
  const incident=report.incident;
  if(!incident||incident.expected!==16||incident.received!==16||incident.unique!==15||incident.recovered!==16||
     !Array.isArray(incident.missing)||incident.missing.length!==1||incident.missing[0]!=='B:2:0:1'||
     !Array.isArray(incident.duplicate)||incident.duplicate.length!==1||incident.duplicate[0]!=='A:2:0:1')
    return '首批回执不一致。应能找到重复的 A 和缺失的 B，取回后有 16 份。';
  if(!Array.isArray(report.history)||report.history.length!==6)return '缺少逐步更新记录。';
  for(const [i,expected] of reference.history.entries()){
    const actual=report.history[i];
    if(!actual||Object.keys(expected).some(k=>!same(actual[k],expected[k])))
      return '第 '+(i+1)+' 步和默认实验不同。请用原始设置复现，再单独比较改动。';
  }
  if(!same(report.probability,reference.probability)||
    ['total','before','after'].some(k=>report.evaluation?.[k]!==reference.evaluation[k]))
    return '最终概率或留出集结果与默认实验不一致。请检查评估题集和随机种子。';
  return '';
}
