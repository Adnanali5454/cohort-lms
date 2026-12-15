export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type FieldType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'email'
  | 'password'
  | 'text'
  | 'enum'
  | 'array'
  | 'object'

export type AuthRequirement =
  | 'none'
  | 'any'
  | 'admin'
  | 'mentor'
  | 'learner'
  | 'super_admin'

export interface FieldDefinition {
  name: string
  type: FieldType
  description: string
  required: boolean
  example?: string | number | boolean
  default?: string | number | boolean
  enum?: string[]
  min?: number
  max?: number
  minLength?: number
  maxLength?: number
  items?: FieldDefinition[]
  fields?: FieldDefinition[]
}

export interface QueryParamDefinition {
  name: string
  type: 'string' | 'number' | 'boolean'
  description: string
  required: boolean
  example?: string
  enum?: string[]
}

export interface PathParamDefinition {
  name: string
  type: 'string'
  description: string
  example?: string
}

export interface EndpointDefinition {
  id: string
  method: HttpMethod
  path: string
  summary: string
  description?: string
  category: string
  auth: AuthRequirement
  pathParams?: PathParamDefinition[]
  queryParams?: QueryParamDefinition[]
  body?: FieldDefinition[]
  responseExample?: Record<string, unknown>
  tags?: string[]
}

export interface ApiCategory {
  name: string
  description?: string
  endpoints: EndpointDefinition[]
}
