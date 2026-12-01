import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import Menu from './Menu';

const mockCategorias = {
  ok: true,
  data: [{ id: 1, nombre: 'Aguachiles', activa: true }],
};

const mockMesas = {
  ok: true,
  data: [
    {
      id: 1,
      numero: 1,
      capacidad: 4,
      estado: 'DISPONIBLE',
      mesero: { id: 2, nombre: 'Carlos Mendoza' },
    },
  ],
};

const mockPlatillos = {
  ok: true,
  items: [
    {
      id: 1,
      nombre: 'Aguachile Verde',
      descripcion: 'Camarón crudo en salsa verde',
      precio: '195.00',
      picante: true,
      disponible: true,
      imagenUrl: 'https://example.com/aguachile.jpg',
      categoria: { id: 1, nombre: 'Aguachiles' },
    },
  ],
};

function MenuWrapper() {
  const [cart, setCart] = useState([]);
  const [keep, setKeep] = useState({ mesa: '', nom: '', notas: '' });
  return (
    <Menu
      usuario={{ id: 2, nombre: 'Carlos Mendoza', rol: 'MESERO' }}
      cart={cart}
      setCart={setCart}
      keep={keep}
      setKeep={setKeep}
      showToast={vi.fn()}
    />
  );
}

describe('Probando vista Menu', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn((url) => {
      if (url.includes('/categorias')) {
        return Promise.resolve({ ok: true, json: async () => mockCategorias });
      }
      if (url.includes('/mesas')) {
        return Promise.resolve({ ok: true, json: async () => mockMesas });
      }
      return Promise.resolve({ ok: true, json: async () => mockPlatillos });
    });
  });

  it('Carga platillos, mesas asignadas al mesero y permite agregar a la comanda', async () => {
    render(<MenuWrapper />);

    expect(await screen.findByText(/aguachile verde/i)).toBeInTheDocument();
    expect(screen.getAllByText(/carlos mendoza/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('option', { name: /mesa 1/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /agregar/i }));
    expect(
      screen.getByRole('button', { name: /enviar (pedido|comanda)/i })
    ).not.toBeDisabled();
  });
});