-- 1. cortes_caja: agregar como NULL, rellenar si hay filas y hacer NOT NULL
ALTER TABLE `cortes_caja`
    ADD COLUMN `firma` VARCHAR(200) NULL,
    ADD COLUMN `hashContenido` VARCHAR(64) NULL;

UPDATE `cortes_caja`
SET
    `firma` = COALESCE(`firma`, CONCAT('legacy-firma-', `id`)),
    `hashContenido` = COALESCE(`hashContenido`, SHA2(CONCAT('corte-', `id`), 256))
WHERE `firma` IS NULL OR `hashContenido` IS NULL;

ALTER TABLE `cortes_caja`
    MODIFY COLUMN `firma` VARCHAR(200) NOT NULL,
    MODIFY COLUMN `hashContenido` VARCHAR(64) NOT NULL;

-- 2. detalle_pedidos: rellenar nombreSnapshot desde platillos si hay filas previas
ALTER TABLE `detalle_pedidos`
    ADD COLUMN `comentario` VARCHAR(255) NULL,
    ADD COLUMN `descripcionSnapshot` TEXT NULL,
    ADD COLUMN `nombreSnapshot` VARCHAR(120) NULL;

UPDATE `detalle_pedidos` dp
LEFT JOIN `platillos` p ON p.`id` = dp.`platilloId`
SET dp.`nombreSnapshot` = COALESCE(dp.`nombreSnapshot`, p.`nombre`, CONCAT('Platillo #', dp.`platilloId`))
WHERE dp.`nombreSnapshot` IS NULL;

ALTER TABLE `detalle_pedidos`
    MODIFY COLUMN `nombreSnapshot` VARCHAR(120) NOT NULL;

-- 3. mesas
ALTER TABLE `mesas`
    ADD COLUMN `activa` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `tipo` VARCHAR(20) NOT NULL DEFAULT 'MESA',
    ADD COLUMN `ubicacion` VARCHAR(20) NULL;

-- 4. pedidos: agregar folio como NULL, rellenar único y luego NOT NULL
ALTER TABLE `pedidos`
    DROP COLUMN `metodoPago`,
    DROP COLUMN `pagadoAt`,
    ADD COLUMN `direccionId` INTEGER NULL,
    ADD COLUMN `folio` VARCHAR(20) NULL,
    ADD COLUMN `modalidad` ENUM('EN_LOCAL', 'RECOGER', 'DOMICILIO') NOT NULL DEFAULT 'EN_LOCAL',
    ADD COLUMN `repartidorRef` VARCHAR(120) NULL,
    ADD COLUMN `usuarioId` INTEGER NULL,
    MODIFY `estado` ENUM('PENDIENTE_ACEPTACION', 'ACEPTADO', 'EN_PREPARACION', 'LISTO_RECOGER', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO') NOT NULL DEFAULT 'PENDIENTE_ACEPTACION';

UPDATE `pedidos`
SET `folio` = CONCAT('PED-', LPAD(`id`, 6, '0'))
WHERE `folio` IS NULL OR `folio` = '';

ALTER TABLE `pedidos`
    MODIFY COLUMN `folio` VARCHAR(20) NOT NULL;

-- 5. usuarios: agregar email como NULL, asignar correo único y luego NOT NULL
ALTER TABLE `usuarios`
    ADD COLUMN `email` VARCHAR(150) NULL,
    ADD COLUMN `emailVerificado` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `telefono` VARCHAR(20) NULL,
    ADD COLUMN `totpBackupCodes` TEXT NULL,
    ADD COLUMN `totpEnabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `totpSecret` VARCHAR(600) NULL,
    MODIFY `rol` ENUM('ADMIN', 'MESERO', 'COCINA', 'CLIENTE') NOT NULL DEFAULT 'CLIENTE';

UPDATE `usuarios`
SET `email` = CONCAT('usuario_', `id`, '@marisqueria.local')
WHERE `email` IS NULL OR `email` = '';

ALTER TABLE `usuarios`
    MODIFY COLUMN `email` VARCHAR(150) NOT NULL;

-- CreateTable
CREATE TABLE `refresh_tokens` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `tokenHash` VARCHAR(64) NOT NULL,
    `expiraEn` DATETIME(3) NOT NULL,
    `revocadoEn` DATETIME(3) NULL,
    `ip` VARCHAR(45) NULL,
    `userAgent` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `refresh_tokens_tokenHash_key`(`tokenHash`),
    INDEX `refresh_tokens_usuarioId_idx`(`usuarioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `password_reset_tokens` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `tokenHash` VARCHAR(64) NOT NULL,
    `expiraEn` DATETIME(3) NOT NULL,
    `usadoEn` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `password_reset_tokens_tokenHash_key`(`tokenHash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auditorias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NULL,
    `accion` VARCHAR(120) NOT NULL,
    `entidad` VARCHAR(60) NOT NULL,
    `entidadId` INTEGER NULL,
    `detalles` JSON NULL,
    `ip` VARCHAR(45) NULL,
    `userAgent` VARCHAR(255) NULL,
    `hashCadena` VARCHAR(64) NOT NULL,
    `firma` VARCHAR(200) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `auditorias_entidad_entidadId_idx`(`entidad`, `entidadId`),
    INDEX `auditorias_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reservaciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `folio` VARCHAR(20) NOT NULL,
    `usuarioId` INTEGER NOT NULL,
    `mesaId` INTEGER NOT NULL,
    `fecha` DATE NOT NULL,
    `horaInicio` DATETIME(3) NOT NULL,
    `horaFin` DATETIME(3) NOT NULL,
    `numPersonas` INTEGER NOT NULL,
    `estado` ENUM('PENDIENTE', 'CONFIRMADA', 'RECHAZADA', 'CANCELADA', 'COMPLETADA') NOT NULL DEFAULT 'PENDIENTE',
    `motivoRechazo` VARCHAR(255) NULL,
    `notas` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `reservaciones_folio_key`(`folio`),
    INDEX `reservaciones_mesaId_fecha_idx`(`mesaId`, `fecha`),
    INDEX `reservaciones_usuarioId_idx`(`usuarioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `historial_pedidos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pedidoId` INTEGER NOT NULL,
    `estado` ENUM('PENDIENTE_ACEPTACION', 'ACEPTADO', 'EN_PREPARACION', 'LISTO_RECOGER', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO') NOT NULL,
    `nota` VARCHAR(255) NULL,
    `usuarioId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `historial_pedidos_pedidoId_idx`(`pedidoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `direcciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `etiqueta` VARCHAR(40) NOT NULL,
    `calleCifrada` VARCHAR(400) NOT NULL,
    `numeroCifrado` VARCHAR(200) NOT NULL,
    `coloniaCifrada` VARCHAR(300) NOT NULL,
    `ciudad` VARCHAR(80) NOT NULL,
    `codigoPostal` VARCHAR(10) NOT NULL,
    `referenciasCifradas` VARCHAR(500) NULL,
    `indicacionesCifradas` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `direcciones_usuarioId_idx`(`usuarioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pagos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pedidoId` INTEGER NOT NULL,
    `metodo` ENUM('EFECTIVO', 'TARJETA', 'TRANSFERENCIA') NOT NULL,
    `monto` DECIMAL(10, 2) NOT NULL,
    `estado` ENUM('PENDIENTE', 'APROBADO', 'RECHAZADO', 'REEMBOLSADO', 'PARCIALMENTE_REEMBOLSADO') NOT NULL DEFAULT 'PENDIENTE',
    `proveedor` VARCHAR(40) NULL,
    `proveedorRef` VARCHAR(120) NULL,
    `rawResponse` JSON NULL,
    `creadoPorId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `pagos_pedidoId_idx`(`pedidoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reembolsos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pagoId` INTEGER NOT NULL,
    `monto` DECIMAL(10, 2) NOT NULL,
    `motivo` VARCHAR(255) NOT NULL,
    `estado` VARCHAR(20) NOT NULL DEFAULT 'PROCESADO',
    `proveedorRef` VARCHAR(120) NULL,
    `procesadoPorId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notificaciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `tipo` VARCHAR(40) NOT NULL,
    `titulo` VARCHAR(120) NOT NULL,
    `mensaje` VARCHAR(500) NOT NULL,
    `leida` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notificaciones_usuarioId_leida_idx`(`usuarioId`, `leida`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `eventos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(120) NOT NULL,
    `descripcion` TEXT NULL,
    `fecha` DATE NOT NULL,
    `hora` DATETIME(3) NULL,
    `imagenUrl` VARCHAR(500) NULL,
    `estado` ENUM('PROXIMO', 'ACTIVO', 'FINALIZADO') NOT NULL DEFAULT 'PROXIMO',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `imagenes_carrusel` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `url` VARCHAR(500) NOT NULL,
    `titulo` VARCHAR(120) NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `enlace` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `pedidos_folio_key` ON `pedidos`(`folio`);

-- CreateIndex
CREATE INDEX `pedidos_usuarioId_idx` ON `pedidos`(`usuarioId`);

-- CreateIndex
CREATE INDEX `pedidos_estado_idx` ON `pedidos`(`estado`);

-- CreateIndex
CREATE UNIQUE INDEX `usuarios_email_key` ON `usuarios`(`email`);

-- AddForeignKey
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `auditorias` ADD CONSTRAINT `auditorias_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reservaciones` ADD CONSTRAINT `reservaciones_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reservaciones` ADD CONSTRAINT `reservaciones_mesaId_fkey` FOREIGN KEY (`mesaId`) REFERENCES `mesas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historial_pedidos` ADD CONSTRAINT `historial_pedidos_pedidoId_fkey` FOREIGN KEY (`pedidoId`) REFERENCES `pedidos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `direcciones` ADD CONSTRAINT `direcciones_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pagos` ADD CONSTRAINT `pagos_pedidoId_fkey` FOREIGN KEY (`pedidoId`) REFERENCES `pedidos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reembolsos` ADD CONSTRAINT `reembolsos_pagoId_fkey` FOREIGN KEY (`pagoId`) REFERENCES `pagos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notificaciones` ADD CONSTRAINT `notificaciones_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;