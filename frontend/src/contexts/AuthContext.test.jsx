import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import Navbar from '../components/Navbar';
import ProtectedRoute from '../components/ProtectedRoute';
import AuthCallback from '../pages/AuthCallback';

function renderSession(path, requireAdmin = false) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/login" element={<p>Login required</p>} />
          <Route path="/unauthorized" element={<p>Access denied</p>} />
          <Route path="/" element={
            <ProtectedRoute requireAdmin={requireAdmin}>
              <Navbar />
              <main>Member dashboard</main>
            </ProtectedRoute>
          } />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it('exchanges the callback once, validates the session and renders member navigation', async () => {
  const user = { has_website_access: true, is_admin: false };
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ token: 'test-session', user }))
    .mockResolvedValueOnce(Response.json(user));
  vi.stubGlobal('fetch', request);
  sessionStorage.setItem('oauth_state', 'expected');

  renderSession('/auth/callback?code=sample&state=expected');
  await screen.findByText('Member dashboard');
  expect(screen.getByRole('button', { name: 'Events' })).toBeDefined();
  expect(request).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenNthCalledWith(1, '/api/auth/discord/callback', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({ code: 'sample', state: 'expected' }),
  }));
  expect(request).toHaveBeenNthCalledWith(2, '/api/auth/me', expect.objectContaining({
    headers: { Authorization: 'Bearer test-session' },
  }));
  expect(sessionStorage.getItem('oauth_state')).toBeNull();
});

it('rejects a mismatched OAuth state without sending the code', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  sessionStorage.setItem('oauth_state', 'expected');

  renderSession('/auth/callback?code=sample&state=wrong');
  await screen.findByText(/Authentication failed\. Please try again/);
  expect(request).not.toHaveBeenCalled();
  expect(sessionStorage.getItem('oauth_state')).toBeNull();
  expect(localStorage.getItem('auth_token')).toBeNull();
});

it('clears an expired session and redirects to login', async () => {
  localStorage.setItem('auth_token', 'expired');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));

  renderSession('/');
  await screen.findByText('Login required');
  expect(localStorage.getItem('auth_token')).toBeNull();
});

it('keeps regular members out of admin routes', async () => {
  localStorage.setItem('auth_token', 'member');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    has_website_access: true, is_admin: false,
  })));

  renderSession('/', true);
  await screen.findByText('Access denied');
  expect(screen.queryByText('Member dashboard')).toBeNull();
});
