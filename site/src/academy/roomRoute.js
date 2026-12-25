import {byId,regions} from './world/regions.js';

export const roomSteps=['read','lab','battle','code'];
export const roomPath=(id,step='read')=>'/?realm='+id+'&step='+step+'#room';
const key='arl.room.v1';
let memory;

export function bookmarkRoom(id,step){
  if(!byId(id)||!roomSteps.includes(step))return;
  memory={id,step};
  try{window.localStorage.setItem(key,JSON.stringify(memory));}catch{/* tab only */}
}

export function lastRoom(){
  try{
    const row=JSON.parse(window.localStorage.getItem(key));
    return byId(row?.id)&&roomSteps.includes(row.step)?row:null;
  }catch{return memory||null;}
}

export function resumeRoom(mark,saved,world){
  if(!mark)return null;
  const region=byId(mark.id);
  if(!region)return null;
  const ok=saved.voyages?.[region.id]?.last;
  const won=world.scores[region.id]===region.moves.length;
  let step=mark.step;
  if(step==='lab'&&ok)step='battle';
  if(step==='battle'&&won)step='code';
  return {region,step,number:regions.indexOf(region)+1};
}
