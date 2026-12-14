export type Outfit = 'everyday' | 'travel' | 'home' | 'study';
export type Backdrop = 'mint' | 'sand' | 'lavender';
export interface WardrobePreferences {
  outfits: Record<string, Outfit>;
  backdrop: Backdrop;
  motion: boolean;
}
export const defaultWardrobe: WardrobePreferences = {outfits:{},backdrop:'mint',motion:true};
export function suggestedOutfit(title: string): Outfit {
  if (/travel|trip|vacation|holiday|여행/i.test(title)) return 'travel';
  if (/home|house|moving|이사|주택|내 집/i.test(title)) return 'home';
  if (/study|school|tuition|course|교육|학비|공부/i.test(title)) return 'study';
  return 'everyday';
}
export function goalOutfit(p: WardrobePreferences, goal?: {id:string;title:string}): Outfit {
  return goal ? p.outfits[goal.id] ?? suggestedOutfit(goal.title) : 'everyday';
}
export function validateWardrobe(p: WardrobePreferences): void {
  if (!p.outfits || Array.isArray(p.outfits) || typeof p.outfits !== 'object' ||
      Object.values(p.outfits).some(v=>!['everyday','travel','home','study'].includes(v)) ||
      !['mint','sand','lavender'].includes(p.backdrop) || typeof p.motion !== 'boolean') {
    throw new Error('Choose a valid outfit, backdrop and motion setting.');
  }
}
