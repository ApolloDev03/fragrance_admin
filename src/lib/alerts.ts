'use client';

import Swal from 'sweetalert2';

// Shared SweetAlert2 helpers so every page shows success/error/confirm in the
// same look-and-feel instead of inline text or the browser's alert()/confirm().
const brandColor = '#c3a75b';

export function alertSuccess(message: string, title = 'Success') {
  return Swal.fire({
    icon: 'success',
    title,
    text: message,
    confirmButtonColor: brandColor,
    timer: 2200,
    timerProgressBar: true,
  });
}

export function alertError(message: string, title = 'Something went wrong') {
  return Swal.fire({
    icon: 'error',
    title,
    text: message,
    confirmButtonColor: brandColor,
  });
}

export async function confirmDelete(itemLabel = 'this item'): Promise<boolean> {
  const result = await Swal.fire({
    icon: 'warning',
    title: 'Are you sure?',
    text: `Delete ${itemLabel}? This can't be undone.`,
    showCancelButton: true,
    confirmButtonText: 'Delete',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#b3261e',
    cancelButtonColor: '#9c9c9c',
    reverseButtons: true,
  });
  return result.isConfirmed;
}

export async function confirmAction(text: string, confirmText = 'Yes'): Promise<boolean> {
  const result = await Swal.fire({
    icon: 'question',
    title: 'Please confirm',
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancel',
    confirmButtonColor: brandColor,
    cancelButtonColor: '#9c9c9c',
    reverseButtons: true,
  });
  return result.isConfirmed;
}
