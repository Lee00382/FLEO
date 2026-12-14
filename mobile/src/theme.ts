export const colors = {
  navy:'#253454', ink:'#23304B', background:'#F6F7FA', white:'#FFFFFF',
  ivory:'#FFF9F3', lavender:'#AAA3D6', mint:'#A7DCCB', peach:'#F2A17F',
  muted:'#748196', border:'#E6E9F1', danger:'#B95656', success:'#317E68',
};
export const gap={xs:4,sm:8,md:12,lg:16,xl:24};

export function percentWidth(value:number): `${number}%` {
  return `${Math.min(100,Math.max(0,value))}%`;
}
