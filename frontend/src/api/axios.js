import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthRoute =
        error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register');
      if (!isAuthRoute && localStorage.getItem('jc_token')) {
        localStorage.removeItem('jc_token');
        localStorage.removeItem('jc_user');
        window.dispatchEvent(new Event('jc-auth-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

/** Securely open or download a protected PDF resume using the JWT token. */
export async function openProtectedResume(resumeUrl, download = false) {
  const url = resumeUrl.startsWith('/api') ? resumeUrl.slice(4) : resumeUrl;
  const response = await api.get(download ? `${url}?download=1` : url, {
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const objectUrl = URL.createObjectURL(blob);
  if (download) {
    const filename = url.split('/').pop() || 'resume.pdf';
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
  } else {
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
  }
}

export default api;
