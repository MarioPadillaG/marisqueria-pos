import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navbar from './Navbar';

describe('Probando componente Navbar según rol', () => {
  it('Oculta Administrar y Corte de caja cuando entra un MESERO', () => {
    render(
      <MemoryRouter>
        <Navbar
          usuario={{ id: 2, nombre: 'Carlos Mendoza', rol: 'MESERO' }}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /menú/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /pedidos/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /mesas/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /administrar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /corte de caja/i })).not.toBeInTheDocument();
  });

  it('Muestra Administrar y Corte de caja cuando entra un ADMIN', () => {
    render(
      <MemoryRouter>
        <Navbar
          usuario={{ id: 1, nombre: 'Administrador General', rol: 'ADMIN' }}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /administrar/i })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: /corte de caja/i })).toHaveAttribute('href', '/corte');
  });
});