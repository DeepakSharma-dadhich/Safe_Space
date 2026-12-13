import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL
})

API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token')
  if (token) req.headers.Authorization = `Bearer ${token}`
  return req
})

export const createCommunity = (data) => API.post('/community', data)
export const getAllCommunities = () => API.get('/community')
export const getMyCommunities = () => API.get('/community/my')
export const getCommunity = (id) => API.get(`/community/${id}`)
export const joinCommunity = (id) => API.post(`/community/${id}/join`)
export const leaveCommunity = (id) => API.post(`/community/${id}/leave`)