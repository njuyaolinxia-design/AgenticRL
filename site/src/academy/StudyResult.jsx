import React from 'react';
import {dailyStatus,reviewDate} from './studyClock';
import {useLearning} from './useLearning';
import {useToday} from './useToday';

// Inline feedback works inside dialogs and full-page exercises alike.
export default function StudyResult({item}){
  const {clock}=useLearning();
  const day=useToday();
  const entry=clock.reviews[item];
  const daily=dailyStatus(clock,day);
  return <small className="study-result" data-complete={daily.count===3} aria-live="polite">
    {daily.count===3?'今日圆满 · 已盖勤修印':'今日修炼 '+daily.count+'/3'}
    {entry&&' · '+reviewDate(entry,day)}
  </small>;
}
