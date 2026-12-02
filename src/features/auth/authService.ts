import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  fetchSignInMethodsForEmail,
  GithubAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  OAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type AuthCredential,
  type User,
} from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'
import type { AuthUser } from '@/stores/authStore'

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

const githubProvider = new GithubAuthProvider()

// In-memory pending credential for linking when the same email is used across providers.
let pendingOAuthCredential: { email: string; credential: AuthCredential } | null = null

export function getPendingOAuthLink() {
  return pendingOAuthCredential
}

export function clearPendingOAuthLink() {
  pendingOAuthCredential = null
}

export function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    emailVerified: user.emailVerified,
    providerIds: user.providerData.map((p) => p.providerId),
  }
}

export async function syncUserDocument(user: User): Promise<void> {
  await setDoc(
    doc(db, 'users', user.uid),
    {
      uid: user.uid,
      email: user.email ?? '',
      displayName: user.displayName ?? '',
      photoURL: user.photoURL ?? '',
      emailVerified: user.emailVerified,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

async function linkPendingCredentialIfMatches(user: User): Promise<void> {
  if (!pendingOAuthCredential) return
  if (user.email && user.email.toLowerCase() === pendingOAuthCredential.email.toLowerCase()) {
    try {
      await linkWithCredential(user, pendingOAuthCredential.credential)
    } finally {
      pendingOAuthCredential = null
    }
  }
}

export function mapAuthError(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
  }

  switch (error.code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please check your credentials and try again.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.'
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled before completion.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.'
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.'
    case 'auth/requires-recent-login':
      return 'Please sign in again before making this change.'
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.'
    default:
      return error.message || 'Authentication failed. Please try again.'
  }
}

async function handleOAuthError(error: unknown): Promise<never> {
  if (
    error instanceof FirebaseError &&
    error.code === 'auth/account-exists-with-different-credential'
  ) {
    const email = (error.customData?.email as string | undefined) ?? ''
    const credential = OAuthProvider.credentialFromError(error)
    if (email && credential) {
      pendingOAuthCredential = { email, credential }
      try {
        const methods = await fetchSignInMethodsForEmail(auth, email)
        if (methods.length > 0) {
          const readable = methods
            .map((m) =>
              m === 'google.com'
                ? 'Google'
                : m === 'github.com'
                  ? 'GitHub'
                  : m === 'password'
                    ? 'Email & Password'
                    : m,
            )
            .join(', ')
          throw new Error(
            `An account for ${email} already exists with ${readable}. Sign in with ${readable} to link your accounts.`,
          )
        }
      } catch (inner) {
        if (inner instanceof Error && inner.message.includes('already exists')) {
          throw inner
        }
      }
      throw new Error(
        `An account for ${email} already exists with another sign-in method. Sign in with your existing method to link them.`,
      )
    }
  }
  throw new Error(mapAuthError(error))
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    await linkPendingCredentialIfMatches(cred.user)
    void syncUserDocument(cred.user).catch((err) => {
      console.warn('Could not sync user profile:', err)
    })
    return cred.user
  } catch (err) {
    throw new Error(mapAuthError(err))
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<User> {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() })
    }
    await sendEmailVerification(cred.user)
    void syncUserDocument(cred.user).catch((err) => {
      console.warn('Could not sync user profile:', err)
    })
    return cred.user
  } catch (err) {
    throw new Error(mapAuthError(err))
  }
}

export async function signInWithGoogle(): Promise<User> {
  try {
    const cred = await signInWithPopup(auth, googleProvider)
    await linkPendingCredentialIfMatches(cred.user)
    void syncUserDocument(cred.user).catch((err) => {
      console.warn('Could not sync user profile:', err)
    })
    return cred.user
  } catch (err) {
    return handleOAuthError(err)
  }
}

export async function signInWithGithub(): Promise<User> {
  try {
    const cred = await signInWithPopup(auth, githubProvider)
    await linkPendingCredentialIfMatches(cred.user)
    void syncUserDocument(cred.user).catch((err) => {
      console.warn('Could not sync user profile:', err)
    })
    return cred.user
  } catch (err) {
    return handleOAuthError(err)
  }
}

export async function sendResetEmail(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(auth, email)
  } catch (err) {
    throw new Error(mapAuthError(err))
  }
}

export async function resendVerificationEmail(): Promise<void> {
  const user = auth.currentUser
  if (!user) throw new Error('You must be signed in to verify your email.')
  try {
    await sendEmailVerification(user)
  } catch (err) {
    throw new Error(mapAuthError(err))
  }
}

export async function updateUserDisplayName(displayName: string): Promise<void> {
  const user = auth.currentUser
  if (!user) throw new Error('You must be signed in.')
  await updateProfile(user, { displayName: displayName.trim() })
  await syncUserDocument(user)
}

export async function logout(): Promise<void> {
  clearPendingOAuthLink()
  await signOut(auth)
}
