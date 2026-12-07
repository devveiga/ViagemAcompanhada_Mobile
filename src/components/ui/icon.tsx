import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ColorValue, StyleProp, ViewStyle } from 'react-native'

type IosName = Extract<SymbolViewProps['name'], string>
type AndroidName = NonNullable<Exclude<SymbolViewProps['name'], string>['android']>

/**
 * Ícones do app: SF Symbols no iOS e Material Symbols no Android/web
 * (fonte embutida no expo-symbols — funciona no Expo Go, sem assets extras).
 */
export const ICONS = {
  home: { ios: 'house', iosActive: 'house.fill', android: 'home' },
  history: { ios: 'clock.arrow.circlepath', iosActive: 'clock.arrow.circlepath', android: 'history' },
  portfolio: { ios: 'photo.on.rectangle.angled', iosActive: 'photo.fill.on.rectangle.fill', android: 'photo_library' },
  profile: { ios: 'person.crop.circle', iosActive: 'person.crop.circle.fill', android: 'account_circle' },
  map: { ios: 'map', iosActive: 'map.fill', android: 'map' },
  navigate: { ios: 'location.north.line.fill', iosActive: 'location.north.line.fill', android: 'navigation' },
  locate: { ios: 'location', iosActive: 'location.fill', android: 'my_location' },
  pin: { ios: 'mappin.and.ellipse', iosActive: 'mappin.and.ellipse', android: 'location_on' },
  flag: { ios: 'flag.checkered', iosActive: 'flag.checkered', android: 'sports_score' },
  check: { ios: 'checkmark.circle', iosActive: 'checkmark.circle.fill', android: 'check_circle' },
  stop: { ios: 'stop.circle', iosActive: 'stop.circle.fill', android: 'stop_circle' },
} as const satisfies Record<string, { ios: IosName; iosActive: IosName; android: AndroidName }>

export type IconName = keyof typeof ICONS

interface IconProps {
  name: IconName
  color: ColorValue
  size?: number
  /** Usa a variante preenchida no iOS (ex.: aba selecionada). */
  active?: boolean
  style?: StyleProp<ViewStyle>
}

export function Icon({ name, color, size = 24, active, style }: IconProps) {
  const icon = ICONS[name]
  return (
    <SymbolView
      name={{ ios: active ? icon.iosActive : icon.ios, android: icon.android, web: icon.android }}
      tintColor={color}
      size={size}
      style={style}
    />
  )
}
