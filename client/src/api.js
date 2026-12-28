const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let message = 'Request failed';
    try {
      const data = await res.json();
      message = data.error || message;
    } catch {
      // no JSON body
    }
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  books: {
    list: () => request('/books'),
    create: (data) => request('/books', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/books/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/books/${id}`, { method: 'DELETE' }),
  },
  members: {
    list: () => request('/members'),
    create: (data) => request('/members', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/members/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/members/${id}`, { method: 'DELETE' }),
  },
  loans: {
    list: (status) => request(`/loans${status ? `?status=${status}` : ''}`),
    issue: (data) => request('/loans', { method: 'POST', body: JSON.stringify(data) }),
    return: (id) => request(`/loans/${id}/return`, { method: 'PUT' }),
    renew: (id) => request(`/loans/${id}/renew`, { method: 'PUT' }),
  },
};
