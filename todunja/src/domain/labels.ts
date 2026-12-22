import type {Label} from '@/api/generated'
import {cssColor} from './colors'

export const labelColor = (label: Pick<Label, 'hex_color'>): string | null => cssColor(label.hex_color)
