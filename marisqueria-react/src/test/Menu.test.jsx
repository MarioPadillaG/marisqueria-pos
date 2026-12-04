import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Menu from '../vistas/Menu';

vi.mock('../componentes/GetCategoria', () => ({
  default: ({ value, onChange, placeholder }) => (
    <select aria-label="Categoría" value={value} onChange={onChange}>
      <option value="">{placeholder}</option>
    </select>
  ),
}));

describe('Componente Menu (asíncrono)', () => {
  it('carga platillos y mesas desde la API y permite agregar productos a la comanda', async () => {
    const fetchMock = vi.fn((url) => {
      if (url.includes('/mesas')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            data: [
              { id: 1, numero: 5, capacidad: 4, estado: 'DISPONIBLE', meseroId: 1, mesero: { nombre: 'Carlos' } },
            ],
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          items: [
            {
              id: 1,
              nombre: 'Aguachile Verde',
              descripcion: 'Camarón fresco con chile serrano',
              precio: 185,
              disponible: true,
              picante: true,
              imagenUrl: '',
              categoria: { nombre: 'Aguachiles' },
            },
            {
              id: 2,
              nombre: 'Tostada de Ceviche',
              descripcion: 'Pescado marinado al limón',
              precio: 65,
              disponible: false,
              picante: false,
              imagenUrl: '',
              categoria: { nombre: 'Tostadas' },
            },
          ],
        }),
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    const setCart = vi.fn();
    const setKeep = vi.fn();
    const showToast = vi.fn();

    render(
      <Menu
        usuario={{ id: 1, nombre: 'Administrador General', rol: 'ADMIN' }}
        cart={[]}
        setCart={setCart}
        keep={{ mesa: '', nom: '', notas: '' }}
        setKeep={setKeep}
        showToast={showToast}
      />
    );

    // Espera las respuestas asíncronas de la API
    expect(await screen.findByText(/Aguachile Verde/)).toBeInTheDocument();
    expect(await screen.findByText(/Mesa 5/)).toBeInTheDocument();
    expect(screen.getByText('Tostada de Ceviche')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agotado' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled();

    // Verifica interacción con el carrito y llamada a la API
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(setCart).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/platillos'),
      expect.objectContaining({ method: 'GET' })
    );
  });
});