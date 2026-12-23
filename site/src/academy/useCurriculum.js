import {useSyncExternalStore} from 'react';
import {useProgress} from './common.jsx';
import {useLearning} from './useLearning.js';
import {describe,subscribe,snapshot,serverSnapshot,isTemporary} from './world/progress.js';
import {curriculum} from './curriculum.js';

export function useCurriculum(){
  const course=useProgress();
  const saved=useLearning();
  const world=describe(useSyncExternalStore(subscribe,snapshot,serverSnapshot));
  return {...curriculum(saved,course,world),saved,course,world,temporary:saved.temporary||course.volatile||isTemporary()};
}
