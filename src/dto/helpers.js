export const isPopulated = (value) =>
  value !== null && typeof value === 'object' && !('toHexString' in value);

export const toId = (reference) => (reference && reference._id) ?? reference;
