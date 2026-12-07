import { decode } from 'base64-arraybuffer'
import { router } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { File } from 'expo-file-system'
import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { Alert, Pressable, StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { useAuth } from '@/context/auth-context'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/hooks/use-theme'

export default function OnboardingScreen() {
  const theme = useTheme()
  const { session, profile, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Hidrata o formulário quando o perfil chega do Supabase (carregamento assíncrono).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '')
      setPhone(profile.phone ?? '')
      setBio(profile.bio ?? '')
      setAvatarUrl(profile.avatar_url)
    }
  }, [profile])
  /* eslint-enable react-hooks/set-state-in-effect */

  async function pickAvatar() {
    if (!session) return
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Autorize o acesso às fotos para escolher um avatar.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] })
    if (result.canceled || result.assets.length === 0) return

    setUploading(true)
    try {
      const asset = result.assets[0]
      const file = new File(asset.uri)
      const base64 = await file.base64()
      const ext = asset.fileName?.split('.').pop() ?? 'jpg'
      const path = `${session.user.id}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, decode(base64), { contentType: asset.mimeType ?? 'image/jpeg', upsert: true })
      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      // O caminho é sempre o mesmo (upsert), então a URL pública não muda —
      // sem isso, o cache de imagem mostraria a foto antiga mesmo após o upload.
      const bustedUrl = `${data.publicUrl}?v=${Date.now()}`
      await supabase.from('profiles').update({ avatar_url: bustedUrl }).eq('id', session.user.id)
      setAvatarUrl(bustedUrl)
    } catch {
      Alert.alert('Erro', 'Não foi possível enviar a foto.')
    } finally {
      setUploading(false)
    }
  }

  async function onSubmit() {
    if (!session) return
    if (fullName.trim().length < 2) return setError('Nome deve ter no mínimo 2 caracteres.')
    setError(null)
    setSaving(true)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), phone: phone.trim() || null, bio: bio.trim() || null })
      .eq('id', session.user.id)
    setSaving(false)

    if (updateError) {
      setError('Erro ao salvar perfil.')
      return
    }
    await refreshProfile()
    router.replace('/(tabs)')
  }

  const initials = fullName.trim()
    ? fullName.trim().split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
    : '?'

  return (
    <Screen style={{ flexGrow: 1 }}>
      <ThemedText type="subtitle">Complete seu perfil</ThemedText>
      <ThemedText type="muted">Essas informações serão usadas para personalizar sua experiência</ThemedText>

      <Pressable onPress={pickAvatar} style={styles.avatarWrapper}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: theme.muted }]}>
            <ThemedText type="subtitle">{initials}</ThemedText>
          </View>
        )}
        <ThemedText type="small" themeColor="primary">
          {uploading ? 'Enviando...' : 'Alterar foto'}
        </ThemedText>
      </Pressable>

      <View style={{ gap: Spacing.three }}>
        <Field label="Nome completo" placeholder="Seu nome" value={fullName} onChangeText={setFullName} />
        <Field label="Telefone" placeholder="(11) 99999-9999" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        <Field label="Bio" placeholder="Fale um pouco sobre você..." multiline numberOfLines={3} value={bio} onChangeText={setBio} />

        {error && <ThemedText type="small" themeColor="destructive">{error}</ThemedText>}

        <Button onPress={onSubmit} loading={saving} fullWidth>Concluir</Button>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  avatarWrapper: { alignItems: 'center', gap: Spacing.two, marginVertical: Spacing.three },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  avatarPlaceholder: { alignItems: 'center', justifyContent: 'center' },
})
