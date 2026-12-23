import type { Db } from '../domain/types';
export const refresh = (_: Db) => Promise.resolve();
export const goalOf = (_: number): string | undefined => undefined;
export const assign = (_: number, __: string) => {};
