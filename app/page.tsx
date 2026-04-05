import { redirect } from 'next/navigation'

export default function Home() {
  // Directly point visitors to the primary authenticated area. 
  // Middleware handles dropping unauthenticated users into /login automatically.
  redirect('/dashboard')
}
