import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("admin123", 10);
  const meseroPassword = await bcrypt.hash("mesero123", 10);

  // El schema exige email único: los usuarios del seed ya llevan correo.
  await prisma.usuario.upsert({
    where: { username: "admin" },
    update: { email: "admin@pezgallo.local" },
    create: { nombre: "Administrador General", username: "admin", email: "admin@pezgallo.local", password: adminPassword, rol: "ADMIN", emailVerificado: true }
  });

  const mesero1 = await prisma.usuario.upsert({
    where: { username: "carlos" },
    update: { email: "carlos@pezgallo.local" },
    create: { nombre: "Carlos Mendoza", username: "carlos", email: "carlos@pezgallo.local", password: meseroPassword, rol: "MESERO", emailVerificado: true }
  });

  const mesero2 = await prisma.usuario.upsert({
    where: { username: "laura" },
    update: { email: "laura@pezgallo.local" },
    create: { nombre: "Laura Torres", username: "laura", email: "laura@pezgallo.local", password: meseroPassword, rol: "MESERO", emailVerificado: true }
  });

  const categoriasData = [
    { nombre: "Aguachiles", descripcion: "Camarón crudo curtido en limón y chiles frescos" },
    { nombre: "Ceviches y Tostadas", descripcion: "Pescado, camarón y pulpo preparados al momento" },
    { nombre: "Cócteles", descripcion: "Cócteles fríos con salsa especial de la casa" },
    { nombre: "Platillos Calientes", descripcion: "Filetes, camarones al gusto y caldos" },
    { nombre: "Bebidas", descripcion: "Aguas frescas, refrescos y micheladas" }
  ];
  const categorias = {};
  for (const cat of categoriasData) {
    categorias[cat.nombre] = await prisma.categoria.upsert({ where: { nombre: cat.nombre }, update: {}, create: cat });
  }

  // Menú de ejemplo (solo si todavía no hay platillos)
  if ((await prisma.platillo.count()) === 0) {
    await prisma.platillo.createMany({
      data: [
        { nombre: "Aguachile Verde", descripcion: "Camarón crudo en salsa verde de chile serrano", precio: 195, picante: true, categoriaId: categorias["Aguachiles"].id },
        { nombre: "Aguachile Rojo", descripcion: "Camarón en salsa roja de chile de árbol", precio: 205, picante: true, categoriaId: categorias["Aguachiles"].id },
        { nombre: "Tostada de Pulpo", descripcion: "Pulpo cocido con cebolla morada, pepino y aguacate", precio: 95, categoriaId: categorias["Ceviches y Tostadas"].id },
        { nombre: "Ceviche de Pescado", descripcion: "Pescado fresco curtido en limón", precio: 140, categoriaId: categorias["Ceviches y Tostadas"].id },
        { nombre: "Cóctel de Camarón", descripcion: "Camarón cocido en salsa de la casa", precio: 180, categoriaId: categorias["Cócteles"].id },
        { nombre: "Filete Empanizado", descripcion: "Filete de pescado con arroz y ensalada", precio: 165, categoriaId: categorias["Platillos Calientes"].id },
        { nombre: "Camarones al Mojo de Ajo", descripcion: "Camarones salteados en mantequilla y ajo", precio: 210, categoriaId: categorias["Platillos Calientes"].id },
        { nombre: "Michelada", descripcion: "Cerveza preparada con limón y sal", precio: 70, categoriaId: categorias["Bebidas"].id },
        { nombre: "Agua de Jamaica", descripcion: "Jarra de agua fresca", precio: 45, categoriaId: categorias["Bebidas"].id }
      ]
    });
  }

  for (let i = 1; i <= 6; i++) {
    const meseroAsignado = i <= 3 ? mesero1.id : mesero2.id;
    await prisma.mesa.upsert({
      where: { numero: i },
      update: { meseroId: meseroAsignado },
      create: { numero: i, capacidad: i <= 4 ? 4 : 6, meseroId: meseroAsignado }
    });
  }

  console.log("Seed listo: admin/admin123, carlos/mesero123, laura/mesero123 + categorías, platillos y 6 mesas.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
