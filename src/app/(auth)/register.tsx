import { Link, router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { useAuth } from '@/context/auth-context'

export default function RegisterScreen() {
  const { signUp } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit() {
    if (fullName.trim().length < 2) return setError('Nome deve ter no mínimo 2 caracteres.')
    if (!email.includes('@')) return setError('Email inválido.')
    if (password.length < 6) return setError('Senha deve ter no mínimo 6 caracteres.')
    if (password !== confirmPassword) return setError('As senhas não coincidem.')

    setError(null)
    setLoading(true)
    try {
      await signUp(email.trim(), password, fullName.trim())
      router.replace('/onboarding')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen style={styles.center}>
      <View style={styles.form}>
        <ThemedText type="subtitle">Criar conta grátis</ThemedText>
        <ThemedText type="muted">Comece a planejar sua próxima viagem hoje</ThemedText>

        <Field label="Nome completo" placeholder="Seu nome" value={fullName} onChangeText={setFullName} />
        <Field label="Email" placeholder="seu@email.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Field label="Senha" placeholder="••••••••" secureTextEntry value={password} onChangeText={setPassword} />
        <Field label="Confirmar senha" placeholder="••••••••" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />

        {error && <ThemedText type="small" themeColor="destructive">{error}</ThemedText>}

        <Button onPress={onSubmit} loading={loading} fullWidth>Criar conta</Button>

        <View style={styles.footer}>
          <ThemedText type="small" themeColor="mutedForeground">Já tem uma conta? </ThemedText>
          <Link href="/(auth)/login" replace>
            <ThemedText type="link">Entrar</ThemedText>
          </Link>
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center' },
  form: { gap: Spacing.three },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.two },
})
