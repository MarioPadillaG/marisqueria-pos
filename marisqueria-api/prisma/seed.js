import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("admin123", 10);
  const meseroPassword = await bcrypt.hash("mesero123", 10);

  await prisma.usuario.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      nombre: "Administrador General",
      username: "admin",
      password: adminPassword,
      rol: "ADMIN"
    }
  });

  const mesero1 = await prisma.usuario.upsert({
    where: { username: "carlos" },
    update: {},
    create: {
      nombre: "Carlos Mendoza",
      username: "carlos",
      password: meseroPassword,
      rol: "MESERO"
    }
  });

  const mesero2 = await prisma.usuario.upsert({
    where: { username: "laura" },
    update: {},
    create: {
      nombre: "Laura Torres",
      username: "laura",
      password: meseroPassword,
      rol: "MESERO"
    }
  });

  const categoriasData = [
    { nombre: "Aguachiles", descripcion: "Camarón crudo curtido en limón y chiles frescos" },
    { nombre: "Ceviches y Tostadas", descripcion: "Pescado, camarón y pulpo preparados al momento" },
    { nombre: "Cócteles", descripcion: "Cócteles fríos con salsa especial de la casa" },
    { nombre: "Platillos Calientes", descripcion: "Filetes, camarones al gusto y caldos" },
    { nombre: "Bebidas", descripcion: "Aguas frescas, refrescos y micheladas" }
  ];

  for (const cat of categoriasData) {
    await prisma.categoria.upsert({
      where: { nombre: cat.nombre },
      update: {},
      create: cat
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

  console.log("Seed actualizado: usuarios (admin/admin123, carlos/mesero123, laura/mesero123) y mesas asignadas.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });