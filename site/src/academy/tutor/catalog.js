// Keep the actual question generators out of the shared journal bundle.
import {chapters} from '../story/route.js';

export const levels=['看懂情境','动手算一算','工程判断'];
export const tutorPath='/tutor/';
export const coachLink=t=>tutorPath+'?focus='+t.group+'.'+t.id;
export const practiceLink=id=>tutorPath+'?exercise='+id+'#talk';
export const courses=chapters.flatMap(c=>levels.map((name,n)=>{
  const id=c.id+'.'+(n+1);
  return {id,level:n+1,topic:c.id,title:c.region.place+' · '+name,lab:c.lab,
    hint:c.region.tool,path:practiceLink(id),guide:c.guide};
}));
export const courseById=id=>courses.find(c=>c.id===id);
