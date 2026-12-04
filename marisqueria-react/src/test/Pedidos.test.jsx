import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Pedidos from '../vistas/Pedidos';

vi.mock('../componentes/CobrarModal', () => ({ default: () => null }));
vi.mock('../componentes/TicketModal', () => ({ default: () => null }));

describe('Componente Pedidos (asíncrono)', () => {
  it('obtiene los pedidos desde la API y renderiza folios, platillos y acciones según estado', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          {
            id: 10,
            folio: 'PED-000010',
            estado: 'PENDIENTE_ACEPTACION',
            pagado: false,
            mesa: { numero: 3, mesero: { nombre: 'Carlos' } },
            mesero: { nombre: 'Carlos' },
            clienteNombre: 'Laura',
            detalles: [{ id: 1, cantidad: 2, nombreSnapshot: 'Tostada de ceviche' }],
            notas: 'Sin cebolla',
            propina: 20,
            total: 180,
            createdAt: '2026-12-03T18:00:00.000Z',
          },
          {
            id: 11,
            folio: 'PED-000011',
            estado: 'ENTREGADO',
            pagado: true,
            mesa: null,
            mesero: { nombre: 'Admin' },
            clienteNombre: 'Mario',
            metodoPago: 'EFECTIVO',
            detalles: [{ id: 2, cantidad: 1, nombreSnapshot: 'Cóctel de camarón' }],
            notas: '',
            propina: 0,
            total: 150,
            createdAt: '2026-12-03T18:30:00.000Z',
          },
        ],
      }),
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <Pedidos
        usuario={{ id: 1, nombre: 'Administrador General', rol: 'ADMIN' }}
        showToast={vi.fn()}
      />
    );

    expect(await screen.findByText('PED-000010')).toBeInTheDocument();
    expect(screen.getByText('PED-000011')).toBeInTheDocument();
    expect(screen.getByText(/Tostada de ceviche/)).toBeInTheDocument();
    expect(screen.getByText(/Sin cebolla/)).toBeInTheDocument();
    expect(screen.getByText(/200\.00/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '→ En preparación' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver ticket' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/pedidos',
      expect.objectContaining({ method: 'GET' })
    );
  });
});