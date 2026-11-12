export const db = {
  reactiveExecute: jest.fn(() => {
    // return dummy `unsubscribe` fn
    return jest.fn();
  }),
};
