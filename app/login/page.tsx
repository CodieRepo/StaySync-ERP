import { login } from './actions'

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string }
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-8 border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-blue-800 mb-2">StaySync</h1>
          <p className="text-gray-600 font-medium">Please sign in to your staff account</p>
        </div>

        {searchParams.error && (
          <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm font-semibold">
            {searchParams.error}
          </div>
        )}

        <form className="space-y-6" action={login}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="email">Email</label>
            <input 
              id="email" 
              name="email" 
              type="email" 
              required 
              placeholder="staff@staysync.com"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 transition-shadow" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="password">Password</label>
            <input 
              id="password" 
              name="password" 
              type="password" 
              required 
              placeholder="••••••••"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 transition-shadow" 
            />
          </div>
          <button 
            type="submit" 
            className="w-full p-3 text-lg font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-md"
          >
            Log In
          </button>
        </form>
      </div>
    </div>
  )
}
