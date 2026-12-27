import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Loader2, PawPrint } from 'lucide-react';
import { z } from 'zod';
import api from '../api';
import type { User } from '../types';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LoginResponse {
  access_token: string;
  user: User;
}

export function Login() {
  const navigate = useNavigate();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {email: '', password: ''},
  });

  const loginMutation = useMutation({
    mutationFn: async (values: LoginValues) => {
      const { data } = await api.post<LoginResponse>('/auth/login', values);
      return data;
    },
    onSuccess: (data) => {
      sessionStorage.setItem('token', data.access_token);
      sessionStorage.setItem('user', JSON.stringify(data.user));
      navigate('/dashboard', { replace: true });
    },
  });

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gray-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="mb-4 flex justify-center text-brand-blue">
          <PawPrint className="h-12 w-12" />
        </div>
        <h1 className="text-center text-3xl font-bold tracking-tight text-gray-950">
          Fern Paw <span className="text-brand-green">DBMS</span>
        </h1>
        <p className="mt-2 text-center text-sm text-gray-600">Local veterinary practice demo</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <form onSubmit={form.handleSubmit((values) => loginMutation.mutate(values))} className="rounded-md border border-gray-200 bg-white px-4 py-8 shadow-sm sm:px-8">
          <div className="space-y-5">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Email address</span>
              <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" autoComplete="username" required type="email" {...form.register('email')} />
              {form.formState.errors.email ? <span className="mt-1 block text-xs text-red-600">Enter a valid email.</span> : null}
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Password</span>
              <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" autoComplete="current-password" required type="password" {...form.register('password')} />
            </label>
            <button className="flex min-h-11 w-full items-center justify-center rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60" disabled={loginMutation.isPending} type="submit">
              {loginMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Sign in'}
            </button>
          </div>

          <div className="mt-6 rounded-md bg-gray-50 p-3 text-center text-xs text-gray-500">

            Use the local demo account you configured at startup. All records are synthetic.
            {loginMutation.isError && <p role="alert" className="mt-2 text-red-700">Sign-in failed. Check the account and local API.</p>}
          </div>
        </form>
      </div>
    </div>
  );
}
