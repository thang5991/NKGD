export type TradingAccountType = 'live' | 'demo' | 'prop';

export interface PropRules {
  profitTargetPercent: number;
  maxDailyLossPercent: number;
  maxTotalDrawdownPercent: number;
}

export interface TradingAccount {
  id: string;
  name: string;
  broker: string;
  type: TradingAccountType;
  currency: string;
  balance: number;
  riskPercent: number;
  color: string;
  archived: boolean;
  propRules?: PropRules;
  createdAt: string;
  updatedAt: string;
}

export type TradingAccountInput = Pick<
  TradingAccount,
  'name' | 'broker' | 'type' | 'currency' | 'balance' | 'riskPercent' | 'color' | 'propRules'
>;

export const DEFAULT_ACCOUNT_ID = 'account-default';
