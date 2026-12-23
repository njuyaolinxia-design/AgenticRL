import {useMemo,useSyncExternalStore} from 'react';
import {readLearning,parseLearning,learningTemporary,serverLearning,subscribeLearning} from './learning.js';

export function useLearning(){
  const raw=useSyncExternalStore(subscribeLearning,readLearning,serverLearning);
  return useMemo(()=>({...parseLearning(raw),temporary:learningTemporary()}),[raw]);
}
