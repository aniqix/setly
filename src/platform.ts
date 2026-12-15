import { Capacitor } from '@capacitor/core'

/** True inside the Android app, false in a normal browser. */
export const isNative = Capacitor.isNativePlatform()

/** Custom-scheme link that brings the user back to the app after browser sign-in. */
export const NATIVE_AUTH_REDIRECT = 'app.setly.android://login-callback'
