import { createClient } from '@/lib/supabase/server'
import { updateRoomStatus } from '@/app/actions/rooms'
import CheckInModal from './_components/CheckInModal'
import CheckOutModal from './_components/CheckOutModal'

export default async function DashboardPage() {
  const supabase = await createClient()

  // Note: we grab the associated active bookings to enable Check-Out logic
  const { data: rooms, error } = await supabase
    .from('rooms')
    .select(`
      *,
      bookings (
        id,
        status
      )
    `)
    .eq('bookings.status', 'Active') // Filter to only get active bookings attached to the room (returns [] for strings without one)
    .order('room_number', { ascending: true })

  // If the above filter `.eq('bookings.status', 'Active')` removes Available rooms entirely due to inner join quirks in Postgrest, removing it and filtering booking arrays natively is safer for MVP:
  const { data: allRooms, error: roomsError } = await supabase
    .from('rooms')
    .select('*, bookings(id, status)')
    .order('room_number', { ascending: true })

  if (roomsError) return <div>Failed to load rooms.</div>

  // Keep only 'Active' bookings on the client explicitly to avoid postgrest syntax snags
  const processedRooms = allRooms?.map(room => ({
    ...room,
    bookings: room.bookings?.filter((b: any) => b.status === 'Active') || []
  }))

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single()

  return (
    <div className="p-8 max-w-6xl mx-auto font-sans">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Room Status Dashboard</h1>
        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold uppercase tracking-wide">
          Role: {profile?.role || 'Unknown'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {processedRooms?.map((room) => (
          <div key={room.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Room {room.room_number}</h2>
                <span className={`px-2 py-1 text-xs font-bold rounded-md ${
                  room.status === 'Available' ? 'bg-green-100 text-green-700' :
                  room.status === 'Occupied' ? 'bg-red-100 text-red-700' :
                  room.status === 'Dirty' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {room.status}
                </span>
              </div>
              <p className="text-gray-500 text-sm font-medium">{room.type}</p>
            </div>

            {profile?.role === 'cleaner' && room.status === 'Dirty' && (
              <form action={async () => {
                'use server'
                await updateRoomStatus(room.id, 'Available')
              }} className="mt-6">
                <button 
                  type="submit" 
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm"
                >
                  Mark as Cleaned
                </button>
              </form>
            )}
            
            {(profile?.role === 'receptionist' || profile?.role === 'admin') && room.status === 'Available' && (
              <CheckInModal room={room} />
            )}

            {(profile?.role === 'receptionist' || profile?.role === 'admin') && room.status === 'Occupied' && (
              <CheckOutModal room={room} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
