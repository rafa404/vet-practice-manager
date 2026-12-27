import axios from 'axios';
import toast from 'react-hot-toast';

export interface ListResponse<T> {
  data: T[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const api = axios.create({
  baseURL: 'http://127.0.0.1:3000',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message || 'Request failed';
    const normalizedMessage = Array.isArray(message) ? message[0] : message;

    if (status === 401 && window.location.pathname !== '/login') {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.location.href = '/login';
    }

    if (status !== 401) {
      toast.error(normalizedMessage);
    }

    return Promise.reject(new ApiError(normalizedMessage, status));
  },
);

export const toList = <T,>(payload: T[] | ListResponse<T> | undefined): T[] => {
  if (!payload) return [];
  return Array.isArray(payload) ? payload : payload.data;
};

export const getList = async <T,>(path: string, params?: Record<string, string | number | undefined>): Promise<ListResponse<T>> => {
  const { data } = await api.get<T[] | ListResponse<T>>(path, { params });
  return Array.isArray(data) ? { data } : data;
};

export const getItem = async <T,>(path: string): Promise<T> => {
  const { data } = await api.get<T>(path);
  return data;
};

export const createItem = async <T,>(path: string, payload: Record<string, unknown>): Promise<T> => {
  const { data } = await api.post<T>(path, payload);
  return data;
};

export const updateItem = async <T,>(path: string, payload: Record<string, unknown>): Promise<T> => {
  const { data } = await api.patch<T>(path, payload);
  return data;
};

export const deleteItem = async <T,>(path: string): Promise<T> => {
  const { data } = await api.delete<T>(path);
  return data;
};

export default api;
