import type { AccommodationType, ExpenseCategory, ItineraryItemType, TransportType, TripStatus } from '@/types'

export const INTERESTS_OPTIONS = [
  'Cultura', 'Gastronomia', 'Natureza', 'Praia', 'Aventura', 'Compras',
  'Histórico', 'Arte', 'Noite', 'Família', 'Luxo', 'Econômico',
]

export const TRANSPORT_OPTIONS: { value: TransportType; label: string }[] = [
  { value: 'aviao', label: 'Avião' },
  { value: 'onibus', label: 'Ônibus' },
  { value: 'trem', label: 'Trem' },
  { value: 'carro', label: 'Carro próprio' },
  { value: 'navio', label: 'Navio / Ferry' },
  { value: 'outro', label: 'Outro' },
]

export const ACCOMMODATION_OPTIONS: { value: AccommodationType; label: string }[] = [
  { value: 'hotel', label: 'Hotel' },
  { value: 'hostel', label: 'Hostel' },
  { value: 'airbnb', label: 'Airbnb' },
  { value: 'pousada', label: 'Pousada' },
  { value: 'camping', label: 'Camping' },
  { value: 'outro', label: 'Outro' },
]

export const EXPENSE_CATEGORY_OPTIONS: { value: ExpenseCategory; label: string }[] = [
  { value: 'transporte', label: 'Transporte' },
  { value: 'hospedagem', label: 'Hospedagem' },
  { value: 'alimentacao', label: 'Alimentação' },
  { value: 'passeio', label: 'Passeio' },
  { value: 'compras', label: 'Compras' },
  { value: 'outro', label: 'Outro' },
]

export const ITEM_TYPE_LABEL: Record<ItineraryItemType, string> = {
  passeio: 'Passeio',
  refeicao: 'Refeição',
  transporte: 'Transporte',
  hospedagem: 'Hospedagem',
  outro: 'Outro',
}

export const ITEM_TYPE_COLOR: Record<ItineraryItemType, string> = {
  passeio: '#16a34a',
  refeicao: '#ea580c',
  transporte: '#2563eb',
  hospedagem: '#9333ea',
  outro: '#6b7280',
}

export const STATUS_LABEL: Record<TripStatus, string> = {
  rascunho: 'Rascunho',
  planejada: 'Planejada',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
}

export const STATUS_OPTIONS: { value: TripStatus; label: string }[] = [
  { value: 'rascunho', label: 'Rascunho' },
  { value: 'planejada', label: 'Planejada' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'concluida', label: 'Concluída' },
]

export const EXPENSE_CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  transporte: 'Transporte',
  hospedagem: 'Hospedagem',
  alimentacao: 'Alimentação',
  passeio: 'Passeio',
  compras: 'Compras',
  outro: 'Outro',
}
