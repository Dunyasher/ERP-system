export type InstituteType = 'school' | 'college' | 'academy' | 'short_course';
export type SubscriptionPlan = 'free' | 'basic' | 'premium' | 'enterprise';

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}
