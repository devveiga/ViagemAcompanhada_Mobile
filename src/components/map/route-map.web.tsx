import { StyleSheet, View } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { useTheme } from '@/hooks/use-theme'

import type { RouteMapProps } from './route-map'

export type { MapMarker, MapPath, MapUser, RouteMapHandle, RouteMapProps } from './route-map'

/** A WebView não existe na web: o mapa só é exibido no app (Android/iOS). */
export function RouteMap({ style }: RouteMapProps) {
  const theme = useTheme()
  return (
    <View style={[styles.box, { backgroundColor: theme.muted }, style]}>
      <ThemedText type="small" themeColor="mutedForeground">O mapa está disponível no app para Android e iOS.</ThemedText>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', padding: 24 },
})
