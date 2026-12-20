/** A page of a list, as every paged endpoint answers it. */
export type Page<T> = {
  content: T[]
  page: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}
