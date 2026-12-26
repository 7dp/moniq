export interface Feedback {
  haptic(): Promise<void>;
  showError(message: string): void;
}
