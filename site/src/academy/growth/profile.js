import brand from '../../../brand.cjs';
import {byId,nextRank,regions,trialPath} from '../world/regions.js';

export const awards=['朱砂剑穗','双鱼玉佩','流光剑气'];

// A realm title records exams. Keep independent engineering evidence separate.
export function ascent(world){
  const goal=nextRank(world.passed.length,world.floor);
  if(!goal)return {label:'八境圆满',action:'回看八境',path:'/world/',text:'八枚道印已齐。换一道工程题，看看能否独立完成。'};
  const ready=regions.find(r=>world.scores[r.id]===r.moves.length&&!world.passed.includes(r.id));
  const region=ready||byId(world.at);
  const label='再得 '+goal.need+' 枚道印，晋入'+goal.name;
  if(ready)return {label,action:'去'+region.place+'考核',path:trialPath(region.id),
    text:'已获得'+region.reward+'。一次答对三题，就能拿到'+region.place+'道印。'};
  const remaining=region.moves.length-world.scores[region.id];
  return {label,action:'前往'+region.place,path:'/world/?realm='+region.id,
    text:region.place+'还差 '+remaining+' 招。击败'+region.spirit+'得到'+region.reward+'，再通过考核得道印。'};
}

export function profileText(world,skills,plan,base){
  const name=id=>byId(id).reward;
  const lines=['# '+brand.siteName+' · 我的修炼记录','',
    '八境称号　'+world.level+'　道印 '+world.passed.length+' / 8　法宝 '+world.relics.length+' / 8',
    '随身法宝　'+(world.equipped?name(world.equipped):'未佩戴'),
    '实战委托　'+plan.done+' / 3　已获得 '+(awards.slice(0,plan.done).join('、')||'暂无配饰'),'',
    '以下记录来自当前浏览器。完成数量表示练习进度，岗位能力还需用真实项目验证。',''];
  for(const row of skills){
    lines.push('## '+row.title+'　'+row.done+' / '+row.total,'',row.goal,'');
    for(const s of row.steps){
      const state=s.retry?'待订正':s.locked?'待解锁':s.done?'已通过':'待完成';
      lines.push('- ['+(s.done?'x':' ')+'] ['+s.title+']('+base+s.path+') · '+state+(s.solo?' · 曾独立通过':''));
    }
    lines.push('');
  }
  lines.push('## 实战委托 · 最近通过的方案','');
  for(const task of plan.rows)lines.push('- '+task.title+' · '+(task.record?.proof||task.status));
  lines.push('','[查看修炼手记]('+base+'/progress/)');
  return lines.join('\n').replace(/[\uD800-\uDFFF]/gu,'�')+'\n';
}
