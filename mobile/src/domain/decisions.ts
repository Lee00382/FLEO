import type { Currency } from './models';
import type { WardrobePreferences } from './wardrobe';

export type BirdStyle = 'auto' | 'young' | 'adult' | 'cozy';
export type DecisionChoice = 'considering' | 'later' | 'skip';
export interface PurchaseScenario {
  amountMinor: number;
  currency: Currency;
  budgetMinor: number;
  spentMinor: number;
  accountBalanceMinor: number;
  payment: 'cash' | 'credit';
  goalTargetMinor: number | null;
  goalAllocatedMinor: number | null;
  monthlySavingMinor: number | null;
}
export interface PurchaseImpact {
  budgetRemainingMinor: number;
  budgetAfterMinor: number;
  cashAfterMinor: number | null;
  cardOwedAfterMinor: number | null;
  goalMonthsBefore: number | null;
  goalMonthsAfter: number | null;
  delayMonths: number | null;
}
export interface PurchaseDecision {
  id: string;
  title: string;
  url: string;
  accountName: string;
  goalName: string | null;
  scenario: PurchaseScenario;
  impact: PurchaseImpact;
  choice: DecisionChoice;
  createdAt: string;
  transactionId: string | null;
}
export interface CompanionPreferences extends WardrobePreferences { goalId: string | null; style: BirdStyle }

function integer(value: number, signed = false): number {
  if (!Number.isSafeInteger(value) || (!signed && value < 0)) throw new Error('Use a valid amount within the supported range.');
  return value;
}

export function purchaseImpact(s: PurchaseScenario): PurchaseImpact {
  if (!['USD','KRW'].includes(s.currency) || !['cash','credit'].includes(s.payment)) throw new Error('Unsupported currency or payment type.');
  integer(s.amountMinor); integer(s.budgetMinor); integer(s.spentMinor,true); integer(s.accountBalanceMinor,true);
  if (s.amountMinor <= 0) throw new Error('Enter the final purchase price, including tax and delivery.');
  const remaining=integer(s.budgetMinor-s.spentMinor,true);
  const after=integer(remaining-s.amountMinor,true);
  const balance=integer(s.accountBalanceMinor+(s.payment==='credit'?s.amountMinor:-s.amountMinor),true);
  let beforeMonths:number|null=null,afterMonths:number|null=null;
  if (s.goalTargetMinor!==null || s.goalAllocatedMinor!==null || s.monthlySavingMinor!==null) {
    if(s.goalTargetMinor===null || s.goalAllocatedMinor===null || s.monthlySavingMinor===null) throw new Error('Complete the goal and monthly saving assumptions.');
    integer(s.goalTargetMinor);integer(s.goalAllocatedMinor);integer(s.monthlySavingMinor);
    if(s.goalTargetMinor<=0 || s.monthlySavingMinor<=0) throw new Error('Monthly goal saving must be greater than zero.');
    const gap=integer(s.goalTargetMinor-s.goalAllocatedMinor,true);
    beforeMonths=Math.ceil(Math.max(0,gap)/s.monthlySavingMinor);
    afterMonths=Math.ceil(Math.max(0,integer(gap+s.amountMinor,true))/s.monthlySavingMinor);
  }
  return {budgetRemainingMinor:remaining,budgetAfterMinor:after,cashAfterMinor:s.payment==='cash'?balance:null,
    cardOwedAfterMinor:s.payment==='credit'?balance:null,goalMonthsBefore:beforeMonths,goalMonthsAfter:afterMonths,
    delayMonths:beforeMonths===null||afterMonths===null?null:afterMonths-beforeMonths};
}

export function normalizeProductLink(input:string):string {
  if (!input.trim()) return '';
  const candidate=input.match(/https:\/\/[^\s<>"']+/i)?.[0];
  if (!candidate || candidate.length>2048) throw new Error('Paste an HTTPS product link, or leave the link blank.');
  let url:URL;
  try {url=new URL(candidate);} catch {throw new Error('This product link is not valid.');}
  if(url.protocol!=='https:' || url.username || url.password || !url.hostname.includes('.') || url.hostname.endsWith('.local') || /^[\d.]+$/.test(url.hostname)) throw new Error('Use a public HTTPS product link without login details.');
  const productKeys=new Set(['id','sku','variant','pid','item','product','productid','itemid']);
  for(const key of [...url.searchParams.keys()]) if(!productKeys.has(key.toLowerCase()))url.searchParams.delete(key);
  url.hash='';
  return url.toString();
}

export function birdStage(style:BirdStyle,allocated:number,target:number):'young'|'adult'|'cozy' {
  if(style!=='auto') return style;
  const ratio=target>0?Math.min(1,Math.max(0,allocated/target)):0;
  return ratio>=0.75?'cozy':ratio>=0.35?'adult':'young';
}

export function validateDecision(d:PurchaseDecision):void {
  if(!d.title.trim()||d.title.length>160||!d.accountName.trim()||!['considering','later','skip'].includes(d.choice)) throw new Error('Complete the purchase details.');
  if(d.url!==normalizeProductLink(d.url)) throw new Error('Please review the product link.');
  const calculated=purchaseImpact(d.scenario);
  for(const key of Object.keys(calculated) as (keyof PurchaseImpact)[]) if(calculated[key]!==d.impact[key]) throw new Error('Recalculate this purchase before saving.');
}
