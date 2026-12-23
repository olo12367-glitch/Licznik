// Moduł Androida: podmienia obrazki widgetów od razu po dotknięciu i trzyma kolejkę wpisów z pulpitu
import { requireOptionalNativeModule } from 'expo';
export interface Tap { k: number; g?: string; d?: string; s?: 'ok' | 'fail'; v?: number; skip?: boolean; q?: number }
export interface Native {
  pending(): string; ack(upTo: number): void; forget(id: number): void; list(): string; state(json: string): void;
  draw(json: string, force: boolean): Promise<boolean>; addListener(e: 'wpis', fn: () => void): { remove(): void };
}
export default requireOptionalNativeModule<Native>('Widgety');
