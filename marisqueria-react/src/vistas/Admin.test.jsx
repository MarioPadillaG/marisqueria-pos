import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Admin from './Admin';

const mockCategorias = {
  ok: true,
  data: [{ id: 1, nombre: 'Aguachiles', activa: true, _count: { platillos: 1 } }],
};

const mockPlatillos = {
  ok: true,
  items: [
    {
      id: 10,
      nombre: 'Aguachile Verde',
      precio: '195.00',
      disponible: true,
      picante: true,
      categoriaId: 1,
      categoria: { id: 1, nombre: 'Aguachiles' },
    },
  ],
};

const mockUsuarios = {
  ok: true,
  data: [{ id: 2, nombre: 'Carlos Mendoza', username: 'carlos', rol: 'MESERO' }],
};

function RutaActual() {
  const location = useLocation();
  return <p data-testid="ruta-actual">{location.pathname}</p>;
}

function renderAdmin(showToast = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<Admin showToast={showToast} />} />
        <Route path="/editar/:id" element={<RutaActual />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Probando vista Admin', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn((url, options) => {
      if (options?.method === 'PUT') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ ok: true, data: { id: 10, disponible: false } }),
        });
      }
      if (url.includes('/categorias')) {
        return Promise.resolve({ ok: true, json: async () => mockCategorias });
      }
      if (url.includes('/auth/usuarios')) {
        return Promise.resolve({ ok: true, json: async () => mockUsuarios });
      }
      return Promise.resolve({ ok: true, json: async () => mockPlatillos });
    });
  });

  it('Muestra categorías, platillos y personal registrado', async () => {
    renderAdmin();

    expect(await screen.findByText('Aguachile Verde')).toBeInTheDocument();
    expect(screen.getByText('Carlos Mendoza')).toBeInTheDocument();
  });

  it('Navega a editar platillo al hacer clic en Editar', async () => {
    renderAdmin();

    await screen.findByText('Aguachile Verde');
    fireEvent.click(screen.getByRole('button', { name: /editar/i }));

    expect(screen.getByTestId('ruta-actual')).toHaveTextContent('/editar/10');
  });

  it('Actualiza la disponibilidad de un platillo mediante PUT', async () => {
    const showToast = vi.fn();
    renderAdmin(showToast);

    const fila = (await screen.findByText('Aguachile Verde')).closest('tr');
    const checkbox = within(fila).getByRole('checkbox');

    fireEvent.click(checkbox);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/platillos/10',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ disponible: false }),
        })
      );
    });
    expect(showToast).toHaveBeenCalledWith('Disponibilidad actualizada');
  });
});