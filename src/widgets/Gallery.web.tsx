import { Card, Txt } from '../ui/kit';
import { WIDGETS } from './model';
export const Gallery = () => <>{WIDGETS.map(w => <Card key={w.name}><Txt b>{w.label}</Txt><Txt dim size={14}>{w.w} × {w.h}. {w.description}</Txt></Card>)}</>;
