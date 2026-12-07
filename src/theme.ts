// Design tokens taken from the "App Despensa" design canvas.
export const colors = {
  bg: '#F5F6F4',
  surface: '#FFFFFF',
  border: '#E1E5E2',
  divider: '#D5DAD6',
  text: '#1C2421',
  muted: '#5F6964',
  placeholder: '#6B7570',

  primary: '#2E7D5B',
  primaryDark: '#1F5C42',
  primarySoft: '#E3F2EA',

  cart: '#1E5EFF',
  cartSoft: '#E8EEFF',
  cartBorder: '#CBD7FF',

  danger: '#C62828',
  dangerText: '#B71C1C',
  dangerSoft: '#FDECEA',
  warning: '#B26A00',
  warningText: '#8A4F00',
  warningSoft: '#FFF3DD',

  scrim: 'rgba(20, 28, 24, 0.45)',
  toast: '#1C2421',
  white: '#FFFFFF',
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** Minimum touch target. */
export const TOUCH = 44;
