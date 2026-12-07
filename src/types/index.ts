// Mesmos tipos usados no site (ViagemAcompanhada), já que o app mobile
// acessa a mesma base de dados Supabase.

export type TripStatus = 'rascunho' | 'planejada' | 'em_andamento' | 'concluida'
export type ItineraryItemType = 'passeio' | 'refeicao' | 'transporte' | 'hospedagem' | 'outro'
export type TransportType = 'aviao' | 'onibus' | 'trem' | 'carro' | 'navio' | 'outro'
export type AccommodationType = 'hotel' | 'hostel' | 'airbnb' | 'pousada' | 'camping' | 'outro'
export type ExpenseCategory = 'transporte' | 'hospedagem' | 'alimentacao' | 'passeio' | 'compras' | 'outro'

export interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  phone: string | null
  created_at: string
  updated_at: string
}

export interface Trip {
  id: string
  user_id: string
  title: string
  destination: string
  origin: string | null
  status: TripStatus
  start_date: string | null
  end_date: string | null
  budget: number | null
  actual_spent: number | null
  transport_type: TransportType | null
  accommodation_type: AccommodationType | null
  interests: string[]
  notes: string | null
  cover_image_url: string | null
  created_at: string
  updated_at: string
}

export interface AlternativeOption {
  title: string
  description: string
  estimated_cost: number | null
  location: string | null
}

export interface ItineraryItem {
  id: string
  trip_id: string
  day_number: number
  time: string | null
  title: string
  description: string | null
  location: string | null
  address: string | null
  type: ItineraryItemType
  estimated_cost: number | null
  actual_cost: number | null
  alternatives: AlternativeOption[]
  order_index: number
  is_completed: boolean
  created_at: string
}

export interface Expense {
  id: string
  trip_id: string
  description: string
  amount: number
  category: ExpenseCategory
  date: string
  receipt_url: string | null
  notes: string | null
  created_at: string
}

export interface TripPhoto {
  id: string
  trip_id: string
  url: string
  caption: string | null
  taken_at: string | null
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  trip_id: string | null
  title: string
  message: string
  scheduled_for: string
  sent_at: string | null
  type: 'lembrete' | 'alerta' | 'info'
  is_read: boolean
}

// IA
export interface TripPreferences {
  destination: string
  origin: string
  startDate: string
  endDate: string
  budget: number
  transportType: TransportType
  accommodationType: AccommodationType
  interests: string[]
  numberOfPeople: number
  additionalNotes: string
}

export interface GeneratedItinerary {
  title: string
  summary: string
  totalEstimatedCost: number
  style?: string
  days: GeneratedDay[]
}

export interface GeneratedDay {
  dayNumber: number
  date: string
  theme: string
  items: GeneratedItem[]
}

export interface GeneratedItem {
  time: string
  title: string
  description: string
  location: string
  address: string
  type: ItineraryItemType
  estimatedCost: number
  alternatives: AlternativeOption[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}
