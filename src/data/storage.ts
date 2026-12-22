import Storage from 'expo-sqlite/kv-store';
export const read = (k: string) => Storage.getItemSync(k);
export const write = (k: string, v: string) => { Storage.setItemSync(k, v); };
