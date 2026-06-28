import { useEffect } from 'react'
import apiClient from '../api/client'

// Pings GET /health every 14 minutes to keep the backend warm
export function useKeepAlive(isAuthenticated) {
  useEffect(() => {
    if (!isAuthenticated) return

    const ping = async () => {
      try {
        await apiClient.get('/health')
      } catch {
        // Silently swallow — this is a background keepalive
      }
    }

    const intervalId = setInterval(ping, 14 * 60 * 1000)
    return () => clearInterval(intervalId)
  }, [isAuthenticated])
}
