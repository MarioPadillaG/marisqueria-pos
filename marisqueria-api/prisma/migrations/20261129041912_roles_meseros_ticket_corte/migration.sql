-- AlterTable
ALTER TABLE `mesas` ADD COLUMN `meseroId` INTEGER NULL;

-- AlterTable
ALTER TABLE `pedidos` ADD COLUMN `meseroId` INTEGER NULL,
    ADD COLUMN `metodoPago` ENUM('EFECTIVO', 'TARJETA', 'TRANSFERENCIA') NULL,
    ADD COLUMN `pagadoAt` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(100) NOT NULL,
    `username` VARCHAR(50) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `rol` ENUM('ADMIN', 'MESERO') NOT NULL DEFAULT 'MESERO',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `usuarios_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cortes_caja` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `fechaDia` VARCHAR(10) NOT NULL,
    `totalVentas` DECIMAL(10, 2) NOT NULL,
    `totalEfectivo` DECIMAL(10, 2) NOT NULL,
    `totalTarjeta` DECIMAL(10, 2) NOT NULL,
    `totalTransferencia` DECIMAL(10, 2) NOT NULL,
    `totalPedidos` INTEGER NOT NULL,
    `observaciones` VARCHAR(255) NULL,
    `usuarioId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `mesas` ADD CONSTRAINT `mesas_meseroId_fkey` FOREIGN KEY (`meseroId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedidos` ADD CONSTRAINT `pedidos_meseroId_fkey` FOREIGN KEY (`meseroId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cortes_caja` ADD CONSTRAINT `cortes_caja_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
