import type { Locale } from './domain/models';

export const strings = {
  home:['Home','홈'], activity:['Activity','내역'], plan:['Plan','계획'], assets:['Assets','자산'],
  settings:['Settings','설정'], accounts:['Accounts','계좌'], transactions:['Transactions','거래'],
  addAccount:['Add account','계좌 추가'], addTransaction:['Add transaction','거래 추가'],
  netWorth:['Net worth','순자산'], liquid:['Liquid funds','현금성 자산'],
  spend:['Expenses this month','이번 달 지출'], income:['Income this month','이번 달 수입'],
  recent:['Recent transactions','최근 거래'], demo:['DEMO DATA · NOT CONNECTED','예시 데이터 · 은행 미연동'],
  search:['Search transactions','거래 검색'], budget:['Monthly budget','월 예산'],
  goals:['Savings goals','저축 목표'], addGoal:['Add goal','목표 추가'],
  nestLater:['Nest building is coming in a later milestone.','제비의 둥지 성장 기능은 추후 추가됩니다.'],
  fxNote:['Illustrative FX: 1 USD = 1,400 KRW · not a live rate','가상 환율: 1 USD = 1,400 KRW · 실시간 환율 아님'],
  updated:['Last updated','마지막 수정'], save:['Save','저장'], cancel:['Cancel','취소'],
  more:['More','더 보기'], noResults:['No matching records','일치하는 내역이 없습니다'],
  category:['Category','카테고리'], amount:['Amount','금액'], name:['Name','이름'],
  language:['Language','언어'], displayCurrency:['Display currency','표시 통화'],
  manual:['Manual account','수동 계좌'], connectionLater:['Bank sync: planned for Plaid Sandbox phase','은행 연동: Plaid Sandbox 단계에서 구현'],
  addBudget:['Edit monthly budget','월 예산 수정'], allocate:['Update allocated amount','배정 금액 수정'],
  total:['Total','합계'], edit:['Edit','수정'], delete:['Delete','삭제'],
  accountHint:['Account balances are snapshots. They are not automatically treated as income.','계좌 잔액은 스냅샷이며 자동으로 수입으로 계산되지 않습니다.'],
} as const;
export type MessageKey=keyof typeof strings;
export function t(key:MessageKey,locale:Locale):string{
  return strings[key][locale==='ko'?1:0];
}
