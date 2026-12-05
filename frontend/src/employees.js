export const backendOrigin = 'http://localhost:3000'
export const employeesPath = '/api/v1/emp/employees'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
const salaryFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })

export function formatJoiningDate(value) {
  const date = new Date(value ?? NaN)
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date)
}

export function formatSalary(value) {
  return Number.isFinite(value) ? salaryFormat.format(value) : '—'
}
