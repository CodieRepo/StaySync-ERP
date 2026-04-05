'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  // Typically you'd use Zod for validation here
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    // A robust app redirects back with an error search parameter or returns an error state
    redirect('/login?error=Could not authenticate user')
  }

  // Once authenticated, redirect to the dashboard
  revalidatePath('/dashboard')
  redirect('/dashboard')
}
