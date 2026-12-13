import { create } from 'zustand'
import toast from 'react-hot-toast'

const RINGTONE_URL = 'https://www.soundjay.com/phone/sounds/phone-ringing-1.mp3'

// Module-level handles survive route navigation
let timerId = null
let countdownId = null
let callTimerId = null
let audioObj = null
let toneIntervalId = null
let audioCtx = null

const stopRingtone = () => {
  if (audioObj) {
    audioObj.pause()
    audioObj = null
  }
  clearInterval(toneIntervalId)
  toneIntervalId = null
  if (audioCtx) {
    audioCtx.close().catch(() => {})
    audioCtx = null
  }
}

const playSynthBeep = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    audioCtx = ctx
    const ringOnce = () => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(440, ctx.currentTime)
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.8)
    }
    ringOnce()
    toneIntervalId = setInterval(ringOnce, 1800)
  } catch (err) {
    console.log('Synth ringtone error:', err)
  }
}

const playRingtone = () => {
  stopRingtone()
  try {
    const audio = new Audio(RINGTONE_URL)
    audio.loop = true
    audioObj = audio
    audio.play().catch(() => {
      playSynthBeep()
    })
  } catch {
    playSynthBeep()
  }
}

export const useFakeCallStore = create((set, get) => ({
  callerName: 'Mom',
  callerNumber: '+91 98765 43210',
  delay: 1,
  scheduled: false,
  countdown: 0,
  callState: 'idle',
  callDuration: 0,

  setCallerName: (callerName) => set({ callerName }),
  setCallerNumber: (callerNumber) => set({ callerNumber }),
  setDelay: (delay) => set({ delay }),

  testCallNow: () => {
    const { callerName } = get()
    if (!callerName.trim()) {
      toast.error('Enter a caller name!')
      return
    }
    clearTimeout(timerId)
    clearInterval(countdownId)
    set({ scheduled: false, countdown: 0, callState: 'ringing' })
    playRingtone()
  },

  scheduleCall: () => {
    const { callerName, delay } = get()
    if (!callerName.trim()) {
      toast.error('Enter a caller name!')
      return
    }

    clearTimeout(timerId)
    clearInterval(countdownId)

    set({ scheduled: true, countdown: delay * 60 })
    toast.success(`Fake call scheduled in ${delay} minute${delay > 1 ? 's' : ''}!`)

    countdownId = setInterval(() => {
      const current = get().countdown
      if (current <= 1) {
        clearInterval(countdownId)
        set({ countdown: 0 })
      } else {
        set({ countdown: current - 1 })
      }
    }, 1000)

    timerId = setTimeout(() => {
      clearInterval(countdownId)
      set({ callState: 'ringing', scheduled: false, countdown: 0 })
      playRingtone()
    }, delay * 60 * 1000)
  },

  answerCall: () => {
    stopRingtone()
    clearInterval(callTimerId)
    set({ callState: 'active', callDuration: 0 })
    callTimerId = setInterval(() => {
      set((state) => ({ callDuration: state.callDuration + 1 }))
    }, 1000)
  },

  declineCall: () => {
    stopRingtone()
    clearInterval(callTimerId)
    set({ callState: 'idle', scheduled: false, countdown: 0 })
    toast('Call declined')
  },

  endCall: () => {
    clearInterval(callTimerId)
    set({ callState: 'idle', scheduled: false, callDuration: 0, countdown: 0 })
    toast('Call ended')
  },

  cancelSchedule: () => {
    clearTimeout(timerId)
    clearInterval(countdownId)
    set({ scheduled: false, countdown: 0 })
    toast('Fake call cancelled')
  },
}))
