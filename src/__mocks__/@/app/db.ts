export const ExpenseRepository = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

export const db = {
  reactiveExecute: jest.fn(() => {
    // return dummy `unsubscribe` fn
    return jest.fn();
  }),
};
