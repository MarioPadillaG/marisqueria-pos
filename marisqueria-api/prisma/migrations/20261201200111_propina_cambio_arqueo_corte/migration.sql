-- AlterTable
ALTER TABLE `cortes_caja` ADD COLUMN `diferencia` DECIMAL(10, 2) NULL,
    ADD COLUMN `efectivoContado` DECIMAL(10, 2) NULL,
    ADD COLUMN `totalPropinas` DECIMAL(10, 2) NOT NULL DEFAULT 0.00;

-- AlterTable
ALTER TABLE `pedidos` ADD COLUMN `cambio` DECIMAL(10, 2) NULL,
    ADD COLUMN `montoRecibido` DECIMAL(10, 2) NULL,
    ADD COLUMN `propina` DECIMAL(10, 2) NOT NULL DEFAULT 0.00;
