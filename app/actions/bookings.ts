'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function checkInGuest(formData: FormData) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // STRICT ROLE CHECK (Application-layer defense to augment RLS)
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (!profile || (profile.role !== 'admin' && profile.role !== 'receptionist')) {
    throw new Error('Forbidden: Only Receptionists and Admins can check in guests.')
  }

  const roomId = parseInt(formData.get('roomId') as string, 10)
  const guestName = formData.get('guestName') as string
  const guestContact = formData.get('guestContact') as string
  const checkInDate = formData.get('checkInDate') as string
  const checkOutDate = formData.get('checkOutDate') as string

  // Call the atomic Stored Procedure executing Check-In
  const { data, error } = await supabase.rpc('check_in_guest', {
    p_room_id: roomId,
    p_guest_name: guestName,
    p_guest_contact: guestContact,
    p_check_in: checkInDate,
    p_check_out: checkOutDate
  })

  if (error) {
    console.error('Check-in failed:', error)
    throw new Error('Failed to complete check-in process. See logs.')
  }

  revalidatePath('/dashboard')
  return data
}

export async function checkOutGuest(roomId: number, bookingId: number) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // STRICT ROLE CHECK
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (!profile || (profile.role !== 'admin' && profile.role !== 'receptionist')) {
    throw new Error('Forbidden: Only Receptionists and Admins can check out guests.')
  }

  // Check-out logic: Flip room to dirty, set booking to completed
  const { error: bookingError } = await supabase
    .from('bookings')
    .update({ status: 'Completed' })
    .eq('id', bookingId)

  if (bookingError) throw new Error('Failed to update booking status')

  const { error: roomError } = await supabase.rpc('update_room_status', {
    p_room_id: roomId,
    p_new_status: 'Dirty'
  })

  if (roomError) throw new Error('Failed to mark room as Dirty')

  revalidatePath('/dashboard')
}
