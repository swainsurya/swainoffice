import { onAuthStateChanged } from 'firebase/auth'
import { useEffect } from 'react'
import { syncUserDocument, toAuthUser } from '@/features/auth/authService'
import { auth } from '@/lib/firebase'
import { useAuthStore } from '@/stores/authStore'

export function AuthListener() {
  const setUser = useAuthStore((s) => s.setUser)
  const setLoading = useAuthStore((s) => s.setLoading)
  const setInitialized = useAuthStore((s) => s.setInitialized)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(toAuthUser(firebaseUser))
        void syncUserDocument(firebaseUser).catch((err) => {
          console.warn('Could not sync user profile:', err)
        })
      } else {
        setUser(null)
      }
      setLoading(false)
      setInitialized(true)
    })

    return () => unsubscribe()
  }, [setUser, setLoading, setInitialized])

  return null
}
