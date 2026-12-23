import type { Db } from '../domain/types';
export const refresh = (_: Db, __?: number) => Promise.resolve();
export const nextQuote = (_: number) => {};
export const assign = (_: number, __: string) => {};
export const forget = (_: number) => {};
