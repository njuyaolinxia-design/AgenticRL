import React, {useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import {labCatalog} from './labCatalog';
import {recordLab} from './learning';
import {useLearning} from './useLearning';
import './LabMark.css';

// A comparison can be done in either order. Remember observations on this
// visit, including across simulator resets. Only the finished lab is saved.
export default function LabMark({id, checks}) {
  const {labs, temporary} = useLearning();
  const {steps} = labCatalog.find(lab => lab.id === id);
  const done = !!labs[id];
  const count = labCatalog.filter(lab => labs[lab.id]).length;
  const [pending, setPending] = useState(() => steps.map((_, i) => i));
  const prior = useRef(checks);
  useEffect(() => {
    // A reset in another tab must not re-save the result still on screen.
    const previous = prior.current;
    prior.current = checks;
    if (done) {
      if (pending.length !== steps.length) setPending(steps.map((_, i) => i));
      return;
    }
    const remaining = pending.filter(i => !checks[i] || previous[i]);
    if (remaining.length === pending.length) return;
    if (remaining.length) setPending(remaining);
    else recordLab(id);
  }, [id, checks, done, pending, steps]);

  return <div className="lab-mark" data-lab={id} data-done={done}>
    <span aria-live="polite" aria-atomic="true">
      <strong>{done ? '实验已完成' : steps.length === 1 ? '动手目标' : '已做 ' + (steps.length - pending.length) + ' / ' + steps.length + ' 步'}</strong>
      {done ? temporary ? '刷新后可能丢失，请允许本地存储。' : '已记入修炼手记。' : steps[pending[0]] + '。'}
    </span>
    <Link to="/progress/">修炼手记 · 实验 {count}/{labCatalog.length} →</Link>
  </div>;
}
