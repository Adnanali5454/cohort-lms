import { authEndpoints } from './api-registry-auth'
import type { EndpointDefinition, ApiCategory } from './api-registry-types'

export const allEndpoints: EndpointDefinition[] = [
  ...authEndpoints,
]

export function getCategories(): ApiCategory[] {
  const categoryMap = new Map<string, EndpointDefinition[]>()

  for (const endpoint of allEndpoints) {
    const existing = categoryMap.get(endpoint.category) || []
    existing.push(endpoint)
    categoryMap.set(endpoint.category, existing)
  }

  return Array.from(categoryMap.entries()).map(([name, endpoints]) => ({
    name,
    endpoints,
  }))
}

export function getEndpointById(id: string): EndpointDefinition | undefined {
  return allEndpoints.find((e) => e.id === id)
}
