import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import { backendOrigin, employeesPath } from '../employees.js'

const deleteErrors = {
  400: 'The employee ID is invalid. Return to the employee list and open the record again.',
  404: 'Employee not found. Return to the employee list to refresh it.',
  429: 'Too many requests. Wait a moment before trying again.',
  500: 'The server could not delete the employee. Try again later.',
}

export default function DeleteEmployeeAction({ employee }) {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const trigger = useRef(null)
  const dialog = useRef(null)
  const cancelButton = useRef(null)
  const pendingDelete = useRef(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => () => pendingDelete.current?.abort(), [])

  function openDialog() {
    setDeleteError('')
    dialog.current.showModal()
    cancelButton.current.focus()
  }

  function closeDialog() {
    if (!pendingDelete.current) dialog.current.close()
  }

  function preventCloseWhileDeleting(event) {
    if (pendingDelete.current) event.preventDefault()
  }

  async function confirmDelete() {
    if (!dialog.current.open || pendingDelete.current) return

    const controller = new AbortController()
    const { signal } = controller
    const query = new URLSearchParams({ eid: employee._id })
    pendingDelete.current = controller
    setIsDeleting(true)
    setDeleteError('')

    try {
      const response = await fetch(`${backendOrigin}${employeesPath}?${query}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.token}` },
        signal,
      })

      if (signal.aborted) return
      if (response.status === 401) {
        logout()
        return
      }
      if (response.status === 204) {
        navigate('/employees', { replace: true })
        return
      }

      setDeleteError(deleteErrors[response.status] ?? 'Could not delete the employee. Try again.')
    } catch {
      if (!signal.aborted) {
        setDeleteError('Could not confirm the deletion because of a connection problem. Check the employee list before trying again.')
      }
    } finally {
      pendingDelete.current = null
      if (!signal.aborted) setIsDeleting(false)
    }
  }

  return (
    <>
      <button className="employee-button employee-delete-button" type="button" ref={trigger} onClick={openDialog}>
        Delete Employee
      </button>
      <dialog
        className="employee-delete-dialog"
        ref={dialog}
        aria-labelledby="employee-delete-title"
        aria-describedby="employee-delete-description"
        onCancel={preventCloseWhileDeleting}
        onClose={() => trigger.current?.focus()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') preventCloseWhileDeleting(event)
        }}
      >
        <h2 id="employee-delete-title">Delete employee?</h2>
        <p id="employee-delete-description">
          Permanently delete <strong>{employee.first_name} {employee.last_name}</strong> from the employee list?
        </p>
        <p className="employee-delete-error" role="alert">{deleteError}</p>
        <div className="employee-header-actions employee-delete-actions">
          <button className="employee-button" type="button" ref={cancelButton} onClick={closeDialog} aria-disabled={isDeleting}>
            Cancel
          </button>
          <button className="employee-button employee-delete-confirm" type="button" onClick={confirmDelete} aria-disabled={isDeleting}>
            {isDeleting ? 'Deleting...' : 'Delete Employee'}
          </button>
        </div>
      </dialog>
    </>
  )
}
