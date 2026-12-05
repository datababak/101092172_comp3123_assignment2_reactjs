import { useState } from 'react'
import { backendOrigin } from '../employees.js'

export default function EmployeeAvatar({ employee, size = 40, loading }) {
  const [failedImage, setFailedImage] = useState(null)
  const picture = employee.profile_picture
  const imageUrl = typeof picture === 'string' && picture.startsWith('/uploads/')
    ? new URL(picture, backendOrigin).href
    : null
  const initials = [employee.first_name, employee.last_name]
    .map((name) => name?.trim().charAt(0) ?? '')
    .join('')
    .toUpperCase()

  if (imageUrl && imageUrl !== failedImage) {
    return (
      <img
        className="employee-avatar"
        src={imageUrl}
        alt=""
        width={size}
        height={size}
        loading={loading}
        onError={() => setFailedImage(imageUrl)}
      />
    )
  }

  return <span className="employee-avatar" aria-hidden="true">{initials || '—'}</span>
}
