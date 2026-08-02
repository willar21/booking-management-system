import { toast } from "sonner";

/**
 * Notification Utilities
 * 
 * Provides a standardized way to show user feedback across the application
 * using the 'sonner' library. This abstracts the library implementation,
 * making it easy to swap if necessary in the future.
 */

/**
 * Display a success notification
 * @param message The text to display
 */
export const showSuccess = (message: string) => {
  toast.success(message);
};

/**
 * Display an error notification
 * @param message The text to display
 */
export const showError = (message: string) => {
  toast.error(message);
};

/**
 * Display a loading/pending notification
 * @param message The text to display
 * @returns The unique ID of the toast, used for dismissing or updating
 */
export const showLoading = (message: string) => {
  return toast.loading(message);
};

/**
 * Programmatically remove a toast notification
 * @param toastId The ID returned by showLoading
 */
export const dismissToast = (toastId: string) => {
  toast.dismiss(toastId);
};