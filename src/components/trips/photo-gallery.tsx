import { decode } from 'base64-arraybuffer'
import * as ImagePicker from 'expo-image-picker'
import { File } from 'expo-file-system'
import { Image } from 'expo-image'
import { useState } from 'react'
import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { Radius, Spacing } from '@/constants/theme'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/hooks/use-theme'
import type { TripPhoto } from '@/types'

export function PhotoGallery({ tripId, photos: initialPhotos }: { tripId: string; photos: TripPhoto[] }) {
  const theme = useTheme()
  const [photos, setPhotos] = useState(initialPhotos)
  const [uploading, setUploading] = useState(false)
  const [selected, setSelected] = useState<TripPhoto | null>(null)
  const [caption, setCaption] = useState('')

  // A tela da viagem recarrega as fotos ao ganhar foco; mantém a galeria em sincronia com o banco.
  const [syncedFrom, setSyncedFrom] = useState(initialPhotos)
  if (initialPhotos !== syncedFrom) {
    setSyncedFrom(initialPhotos)
    setPhotos(initialPhotos)
  }

  async function pickAndUpload() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Autorize o acesso às fotos para adicionar imagens.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.7,
    })
    if (result.canceled || result.assets.length === 0) return

    setUploading(true)
    for (const asset of result.assets) {
      try {
        const file = new File(asset.uri)
        const base64 = await file.base64()
        const ext = asset.fileName?.split('.').pop() ?? 'jpg'
        const path = `${tripId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('trip-photos')
          .upload(path, decode(base64), { contentType: asset.mimeType ?? 'image/jpeg' })
        if (uploadError) throw uploadError

        const { data: { publicUrl } } = supabase.storage.from('trip-photos').getPublicUrl(path)
        const { data, error } = await supabase
          .from('trip_photos')
          .insert({ trip_id: tripId, url: publicUrl })
          .select()
          .single()
        if (error) throw error

        setPhotos(prev => [data as TripPhoto, ...prev])
      } catch {
        Alert.alert('Erro', 'Não foi possível enviar uma das fotos.')
      }
    }
    setUploading(false)
  }

  function openPhoto(photo: TripPhoto) {
    setSelected(photo)
    setCaption(photo.caption ?? '')
  }

  async function saveCaption() {
    if (!selected) return
    await supabase.from('trip_photos').update({ caption }).eq('id', selected.id)
    setPhotos(prev => prev.map(p => (p.id === selected.id ? { ...p, caption } : p)))
    setSelected(null)
  }

  function deletePhoto() {
    if (!selected) return
    const photo = selected
    Alert.alert('Remover foto', 'Tem certeza que deseja remover esta foto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          const path = photo.url.split('/trip-photos/').pop() ?? ''
          await supabase.storage.from('trip-photos').remove([path])
          await supabase.from('trip_photos').delete().eq('id', photo.id)
          setPhotos(prev => prev.filter(p => p.id !== photo.id))
          setSelected(null)
        },
      },
    ])
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.header}>
        <Button onPress={pickAndUpload} loading={uploading}>+ Adicionar fotos</Button>
        <ThemedText type="small" themeColor="mutedForeground">
          {photos.length} foto{photos.length !== 1 ? 's' : ''}
        </ThemedText>
      </View>

      {photos.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: theme.muted }]}>
          <ThemedText themeColor="mutedForeground">Nenhuma foto ainda. Adicione memórias da sua viagem!</ThemedText>
        </View>
      ) : (
        <View style={styles.grid}>
          {photos.map(photo => (
            <Pressable key={photo.id} onPress={() => openPhoto(photo)} style={styles.thumbWrapper}>
              <Image source={{ uri: photo.url }} style={styles.thumb} contentFit="cover" />
            </Pressable>
          ))}
        </View>
      )}

      <Modal visible={!!selected} animationType="fade" transparent onRequestClose={() => setSelected(null)}>
        <View style={styles.modalBackdrop}>
          <ThemedView style={styles.modalCard} type="card">
            {selected && <Image source={{ uri: selected.url }} style={styles.modalImage} contentFit="cover" />}
            <Field placeholder="Legenda (opcional)" value={caption} onChangeText={setCaption} />
            <View style={styles.modalActions}>
              <Button variant="outline" onPress={() => setSelected(null)}>Fechar</Button>
              <Button variant="destructive" onPress={deletePhoto}>Remover</Button>
              <Button onPress={saveCaption}>Salvar</Button>
            </View>
          </ThemedView>
        </View>
      </Modal>
    </View>
  )
}

const THUMB_SIZE = '32%'

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  empty: { borderRadius: Radius.lg, padding: Spacing.six, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  thumbWrapper: { width: THUMB_SIZE, aspectRatio: 1, marginBottom: Spacing.two, borderRadius: Radius.md, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: Spacing.four },
  modalCard: { borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.three },
  modalImage: { width: '100%', aspectRatio: 1, borderRadius: Radius.md },
  modalActions: { flexDirection: 'row', gap: Spacing.two, justifyContent: 'flex-end' },
})
