import { useContext } from 'react'
import { RestaurantNotificationContext } from '../context/contexts'

export function useRestaurantNotifications() {
  return useContext(RestaurantNotificationContext)
}
