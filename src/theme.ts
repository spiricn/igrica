import type { CSSProperties } from 'react'

export interface FontDef { id: string; label: string; family: string; note: string }

export const FONTS: FontDef[] = [
  { id: 'nunito', label: 'Nunito', family: "'Nunito Variable', sans-serif", note: 'variable 200–1000' },
  { id: 'rubik', label: 'Rubik', family: "'Rubik Variable', sans-serif", note: 'variable 300–900' },
  { id: 'mplus', label: 'M PLUS Rounded 1c', family: "'M PLUS Rounded 1c', sans-serif", note: '400–900' },
  { id: 'comfortaa', label: 'Comfortaa', family: "'Comfortaa', sans-serif", note: 'max 700' },
]

export interface Palette {
  id: string
  label: string
  bg: string
  bg2: string
  surface: string
  ink: string
  primary: string
  correct: string
  mascot: string
  tileInk: string
  tiles: string[]
}

export const PALETTES: Palette[] = [
  {
    id: 'sunny', label: 'Сунце',
    bg: '#FFF4D6', bg2: '#FFE3A3', surface: '#FFFFFF', ink: '#3A2E5C',
    primary: '#FF7A45', correct: '#3CC47C', mascot: '#FF7A45', tileInk: '#3A2E5C',
    tiles: ['#FFC94D', '#6CCBF5', '#8EE08E', '#FF9DB8', '#C4A8FF', '#FFA872'],
  },
  {
    id: 'candy', label: 'Бомбона',
    bg: '#F6EEFF', bg2: '#E6D6FF', surface: '#FFFFFF', ink: '#33285E',
    primary: '#FF5C9E', correct: '#2EC4A0', mascot: '#8B6CFF', tileInk: '#33285E',
    tiles: ['#FFB3D1', '#B5C8FF', '#A9EBD6', '#FFD98A', '#D5B8FF', '#FFC2A8'],
  },
  {
    id: 'forest', label: 'Шума',
    bg: '#EAF6E3', bg2: '#CFEBC2', surface: '#FFFFFF', ink: '#1F3D2B',
    primary: '#F2994A', correct: '#2FA36B', mascot: '#F2994A', tileInk: '#1F3D2B',
    tiles: ['#F9D56E', '#9AD9C0', '#B8E08A', '#F4A9A0', '#A9C8F0', '#E8C09A'],
  },
  {
    id: 'night', label: 'Ноћ',
    bg: '#20244D', bg2: '#2E3470', surface: '#3A4186', ink: '#F4F1FF',
    primary: '#FFB84D', correct: '#4ADE9A', mascot: '#FFB84D', tileInk: '#20244D',
    tiles: ['#FFD166', '#7FD8FF', '#9BF0A8', '#FFA3C4', '#CDB4FF', '#FFB38A'],
  },
]

export type TileStyle = 'chunky' | 'flat' | 'outline'
export type TileColors = 'rainbow' | 'single'

export interface Cfg {
  font: string
  weight: number
  palette: string
  tileStyle: TileStyle
  tileColors: TileColors
  radius: number
  sound: boolean
  input: 'draw' | 'keys'
  submit: 'auto' | 'button'
  match: 'lenient' | 'normal' | 'strict'
  pauseMs: number
  /** Presents (paths of six rounds) that make up a day's goal. */
  dailyGoal: number
}

export const DEFAULT_CFG: Cfg = {
  font: 'comfortaa', weight: 900, palette: 'sunny', tileStyle: 'chunky',
  tileColors: 'rainbow', radius: 28, sound: true, input: 'draw', submit: 'auto', match: 'lenient', pauseMs: 1500, dailyGoal: 3,
}

export function themeVars(cfg: Cfg): CSSProperties {
  const p = PALETTES.find((x) => x.id === cfg.palette) ?? PALETTES[0]
  const f = FONTS.find((x) => x.id === cfg.font) ?? FONTS[0]
  return {
    '--bg': p.bg, '--bg2': p.bg2, '--surface': p.surface, '--ink': p.ink,
    '--primary': p.primary, '--correct': p.correct,
    '--mascot': p.mascot, '--tile-ink': p.tileInk,
    '--font': f.family, '--gw': cfg.weight, '--radius': `${cfg.radius}%`,
  } as CSSProperties
}

export const LETTERS = [...'АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ']
export const NUMERALS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
/** Picture → the word she writes for it. Only pictures with one obvious name. */
export const WORDS: { pic: string; word: string }[] = [
  { pic: '1F436', word: 'ПАС' }, { pic: '1F430', word: 'ЗЕЦ' }, { pic: '1F981', word: 'ЛАВ' }, { pic: '1F40C', word: 'ПУЖ' },
  { pic: '1F433', word: 'КИТ' }, { pic: '1F682', word: 'ВОЗ' }, { pic: '1F41F', word: 'РИБА' }, { pic: '1F418', word: 'СЛОН' },
  { pic: '1F438', word: 'ЖАБА' }, { pic: '1F989', word: 'СОВА' }, { pic: '1F308', word: 'ДУГА' }, { pic: '1F697', word: 'АУТО' },
  { pic: '1F33C', word: 'ЦВЕТ' }, { pic: '1F333', word: 'ДРВО' }, { pic: '1F431', word: 'МАЧКА' }, { pic: '1F986', word: 'ПАТКА' },
  { pic: '1F41D', word: 'ПЧЕЛА' }, { pic: '1F382', word: 'ТОРТА' }, { pic: '1F31E', word: 'СУНЦЕ' }, { pic: '1F319', word: 'МЕСЕЦ' },
  { pic: '2708', word: 'АВИОН' }, { pic: '26BD', word: 'ЛОПТА' }, { pic: '1F941', word: 'БУБАЊ' }, { pic: '1F451', word: 'КРУНА' },
  { pic: '1F388', word: 'БАЛОН' }, { pic: '2B50', word: 'ЗВЕЗДА' }, { pic: '1F34E', word: 'ЈАБУКА' }, { pic: '1F34C', word: 'БАНАНА' },
  { pic: '1F353', word: 'ЈАГОДА' }, { pic: '1F992', word: 'ЖИРАФА' }, { pic: '1F42C', word: 'ДЕЛФИН' }, { pic: '1F98B', word: 'ЛЕПТИР' },
  { pic: '1F680', word: 'РАКЕТА' }, { pic: '1F3B8', word: 'ГИТАРА' }, { pic: '1F6B2', word: 'БИЦИКЛ' }, { pic: '1F335', word: 'КАКТУС' },
  { pic: '1F427', word: 'ПИНГВИН' }, { pic: '1F422', word: 'КОРЊАЧА' }, { pic: '1F68C', word: 'АУТОБУС' }, { pic: '1F344', word: 'ПЕЧУРКА' },
  { pic: '1F366', word: 'СЛАДОЛЕД' }, { pic: '1F984', word: 'ЈЕДНОРОГ' }, { pic: '1F41E', word: 'БУБАМАРА' }, { pic: '1F349', word: 'ЛУБЕНИЦА' },
  { pic: '1F681', word: 'ХЕЛИКОПТЕР' },
  { pic: '1F9F8', word: 'МЕДА' }, { pic: '1F43B', word: 'МЕДВЕД' }, { pic: '1F369', word: 'КРОФНА' }, { pic: '1F352', word: 'ТРЕШЊЕ' },
  { pic: '1F36D', word: 'ЛИЗАЛИЦА' }, { pic: '1F48E', word: 'ДИЈАМАНТ' }, { pic: '1F340', word: 'ДЕТЕЛИНА' }, { pic: '1F419', word: 'ХОБОТНИЦА' },
  { pic: '1F33B', word: 'СУНЦОКРЕТ' }, { pic: '1F4FA', word: 'ТЕЛЕВИЗОР' }, { pic: '1F995', word: 'ДИНОСАУРУС' },
]
export const PICS = ['1F34E', '1F986', '2B50', '1F388', '1F41F', '1F431', '1F33C', '1F697', '1F98B']
/** Everything a present can hold; the album shows all of them. */
export const STICKERS = [
  ...PICS,
  '1F436', '1F430', '1F43B', '1F981', '1F418', '1F992', '1F422', '1F438', '1F427', '1F989', '1F41D', '1F41E',
  '1F40C', '1F42C', '1F433', '1F419', '1F984', '1F995', '1F353', '1F34C', '1F349', '1F352', '1F366', '1F36D',
  '1F382', '1F369', '1F308', '1F31E', '1F319', '1F680', '1F682', '2708', '26F5', '1F6B2', '1F68C', '1F681',
  '26BD', '1F3B8', '1F941', '1F451', '1F48E', '1F3A8', '1F9F8', '1F344', '1F335', '1F333', '1F33B', '1F340',
]
export const moji = (code: string) => `${import.meta.env.BASE_URL}openmoji/${code}.svg`
