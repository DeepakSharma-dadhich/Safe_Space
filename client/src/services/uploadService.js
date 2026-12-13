import axios from 'axios'

const API = import.meta.env.VITE_API_URL

export const uploadImageFile = (file, token) => {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected'))
    if (file.size > 4 * 1024 * 1024) {
      return reject(new Error('Image must be smaller than 4MB'))
    }
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const { data } = await axios.post(
          `${API}/upload`,
          { image: reader.result },
          { headers: { Authorization: `Bearer ${token}` } }
        )
        resolve(data.url)
      } catch (err) {
        reject(new Error(err.response?.data?.message || 'Upload failed'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}
