'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateRoomStatus(roomId: number, newStatus: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Execute the secure backend RPC instead of an unrestricted UPDATE
  const { error } = await supabase.rpc('update_room_status', {
    p_room_id: roomId,
    p_new_status: newStatus
  })

  if (error) {
    console.error('Failed to update room:', error)
    throw new Error('Failed to update room status')
  }

  // Purge the Next.js Cache so the dashboard reflects the change
  revalidatePath('/dashboard')
}
