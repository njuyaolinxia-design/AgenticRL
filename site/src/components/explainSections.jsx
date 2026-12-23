import React from 'react';
import Term from './Term';
import {glossary} from '../academy/glossary';

// Only annotate selected vocabulary, once per lesson. Work on the original
// paragraphs so questions, examples, code, links and answers stay untouched.
const aliases={discount:'折扣',mean:'平均分'};
export default function explainSections(sections,ids){
  const pending=new Set(ids);
  return sections.map(({title,body})=>({title,body:explain(body,pending)}));
}

export function explain(body,pending){
  const matches=[];
  for(const id of pending){
    const word=aliases[id]??glossary[id].label;
    const start=body.indexOf(word);
    if(start>=0){
      matches.push({id,word,start});
      pending.delete(id);
    }
  }
  if(!matches.length)return body;
  let cursor=0;
  const parts=[];
  for(const {id,word,start} of matches.sort((a,b)=>a.start-b.start)){
    parts.push(body.slice(cursor,start),<Term key={id} id={id}>{word}</Term>);
    cursor=start+word.length;
  }
  return [...parts,body.slice(cursor)];
}
