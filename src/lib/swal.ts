"use client";

import Swal from "sweetalert2";

const BRAND = "#1c67f0";
const DANGER = "#dc2626";

const toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 2800,
  timerProgressBar: true,
  didOpen: (element) => {
    element.addEventListener("mouseenter", Swal.stopTimer);
    element.addEventListener("mouseleave", Swal.resumeTimer);
  },
});

export function toastSuccess(title: string, text?: string) {
  return toast.fire({ icon: "success", title, text });
}

export function toastError(title: string, text?: string) {
  return toast.fire({ icon: "error", title, text });
}

export function toastInfo(title: string, text?: string) {
  return toast.fire({ icon: "info", title, text });
}

export function alertError(text: string, title = "Terjadi Kesalahan") {
  return Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonText: "Tutup",
    confirmButtonColor: BRAND,
  });
}

export async function confirmDelete(
  text: string,
  title = "Hapus timesheet?"
): Promise<boolean> {
  const result = await Swal.fire({
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: "Ya, hapus",
    cancelButtonText: "Batal",
    confirmButtonColor: DANGER,
    cancelButtonColor: "#64748b",
    reverseButtons: true,
    focusCancel: true,
  });
  return result.isConfirmed;
}

export async function confirmAction(
  text: string,
  title = "Lanjutkan?",
  confirmText = "Ya, lanjutkan"
): Promise<boolean> {
  const result = await Swal.fire({
    icon: "question",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Batal",
    confirmButtonColor: BRAND,
    cancelButtonColor: "#64748b",
    reverseButtons: true,
    focusCancel: true,
  });
  return result.isConfirmed;
}

export async function alertConflict(
  text: string,
  title = "Data sudah berubah"
): Promise<void> {
  const result = await Swal.fire({
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: "Muat ulang",
    cancelButtonText: "Tutup",
    confirmButtonColor: BRAND,
    cancelButtonColor: "#64748b",
    reverseButtons: true,
  });
  if (result.isConfirmed) window.location.reload();
}
