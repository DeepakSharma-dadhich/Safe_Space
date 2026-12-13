import { io } from 'socket.io-client'

let socket = null
let activeToken = null

export const connectSocket = (token) => {
  if (socket && activeToken === token) {
    if (!socket.connected) socket.connect()
    return socket
  }
  if (socket) socket.disconnect()
  activeToken = token
  socket = io(import.meta.env.VITE_SOCKET_URL, {
    auth: { token }
  })
  return socket
}

export const getSocket = () => socket

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
    activeToken = null
  }
}