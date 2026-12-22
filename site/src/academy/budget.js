// Decimal GB for bandwidth and model states, binary MiB for KV allocation.
export const roof = (flopsPerByte, bandwidthGB, peakTF) =>
  Math.min(peakTF, flopsPerByte * bandwidthGB / 1000);
export function modelGB(billions, ranks, stage) {
  const shard=(bytes,level)=>bytes*billions/(stage>=level?ranks:1);
  const weights=shard(2,3), gradients=shard(2,2), optimizer=shard(12,1);
  return {weights,gradients,optimizer,total:weights+gradients+optimizer};
}
export function kvMiB(sequences,tokens,heads,block){
  const allocated=Math.ceil(tokens/block)*block;
  const perToken=2*32*heads*128*2;
  return {allocated,perToken,total:sequences*allocated*perToken/2**20,
    waste:sequences*(allocated-tokens)*perToken/2**20};
}
