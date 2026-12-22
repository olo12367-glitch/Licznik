export const read = (k: string) => localStorage.getItem(k);
export const write = (k: string, v: string) => localStorage.setItem(k, v);
