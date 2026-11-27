export interface SelectOption<T = unknown> {
  label: string;
  value: T;
  sublabel?: string;
  disabled?: boolean;
}