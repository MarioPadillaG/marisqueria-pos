import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Mesas from '../vistas/Mesas';

describe('Componente Mesas (asíncrono)', () => {
  it('solicita las mesas a la API y muestra sus datos y controles de administrador', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { id: 1, numero: 1, capacidad: 4, estado: 'DISPONIBLE', mesero: { nombre: 'Carlos' } },
          { id: 2, numero: 2, capacidad: 6, estado: 'OCUPADA', mesero: null },
        ],
      }),
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <Mesas
        usuario={{ id: 1, nombre: 'Administrador General', rol: 'ADMIN' }}
        showToast={vi.fn()}
      />
    );

    expect(await screen.findByText('Mesa 1')).toBeInTheDocument();
    expect(screen.getByText('Mesa 2')).toBeInTheDocument();
    expect(screen.getByText('Capacidad: 4 personas')).toBeInTheDocument();
    expect(screen.getByText('Mesero: Carlos')).toBeInTheDocument();
    expect(screen.getByText('Mesero: Sin asignar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Eliminar' })).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/mesas',
      expect.objectContaining({ method: 'GET' })
    );
  });
});