import { Image } from 'expo-image'
import { Link } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { useAuth } from '@/context/auth-context'
import { useColorScheme } from '@/hooks/use-color-scheme'

const logoLight = require('@/assets/images/viajai-logo.png')
const logoDark = require('@/assets/images/viajai-logo-dark.png')

export default function LoginScreen() {
  const { signIn } = useAuth()
  const colorScheme = useColorScheme()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit() {
    if (!email || password.length < 6) {
      setError('Informe um email válido e senha com no mínimo 6 caracteres.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      await signIn(email.trim(), password)
    } catch (e) {
      const message = (e as Error).message
      setError(message === 'Invalid login credentials' ? 'Email ou senha incorretos' : message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen style={styles.center}>
      <View style={styles.brand}>
        <Image
          source={colorScheme === 'dark' ? logoDark : logoLight}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="ViajAI"
        />
      </View>

      <View style={styles.form}>
        <ThemedText type="subtitle">Bem-vindo de volta</ThemedText>
        <ThemedText type="muted">Entre na sua conta para continuar planejando</ThemedText>

        <Field label="Email" placeholder="seu@email.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Field label="Senha" placeholder="••••••••" secureTextEntry value={password} onChangeText={setPassword} />

        {error && <ThemedText type="small" themeColor="destructive">{error}</ThemedText>}

        <Button onPress={onSubmit} loading={loading} fullWidth>Entrar</Button>

        <View style={styles.footer}>
          <ThemedText type="small" themeColor="mutedForeground">Não tem uma conta? </ThemedText>
          <Link href="/(auth)/register" replace>
            <ThemedText type="link">Cadastre-se</ThemedText>
          </Link>
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center' },
  brand: { alignItems: 'center', marginBottom: Spacing.five },
  // proporção do arquivo do logo (900x515)
  logo: { width: 220, aspectRatio: 900 / 515 },
  form: { gap: Spacing.three },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.two },
})
