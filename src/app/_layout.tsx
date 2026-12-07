import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { useColorScheme } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { AuthProvider, useAuth } from '@/context/auth-context'

SplashScreen.preventAutoHideAsync()

function RootNavigator() {
  const { session, loading } = useAuth()

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync()
  }, [loading])

  if (loading) return null

  return (
    // No iOS 26+ o SDK 58 deixa o header transparente (Liquid Glass) e o
    // conteúdo passa por baixo dele. As telas usam <Screen> (SafeAreaView),
    // que não compensa a altura do header, então mantemos o header opaco.
    <Stack screenOptions={{ headerTransparent: false }}>
      {/* Sem sessão, "/" aponta para (tabs)/index, que está protegido, e o grupo
          (auth) não tem index — sem redirectTo o app abria em "Unmatched route"
          (viajai:///) numa instalação nova. */}
      <Stack.Protected guard={!!session} redirectTo="/login">
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ title: 'Complete seu perfil', presentation: 'fullScreenModal' }} />
        <Stack.Screen name="trips/new" options={{ title: 'Nova viagem' }} />
        <Stack.Screen name="trips/[id]/index" options={{ title: 'Viagem' }} />
        <Stack.Screen name="trips/[id]/edit" options={{ title: 'Editar viagem' }} />
        <Stack.Screen name="trips/[id]/route" options={{ title: 'Rota da viagem' }} />
        <Stack.Screen name="trips/route-preview" options={{ title: 'Prévia da rota' }} />
      </Stack.Protected>

      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  )
}

export default function RootLayout() {
  const colorScheme = useColorScheme()

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <RootNavigator />
        </ThemeProvider>
      </AuthProvider>
    </SafeAreaProvider>
  )
}
