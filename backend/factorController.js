const fs = require('fs/promises');
const path = require('path');

// Lokasi file sumber faktor emisi
const FACTOR_FILE = path.join(
    __dirname,
    '..',
    'data',
    'snapshot-faktor-emisi.json'
);

// Helper untuk membaca data faktor emisi
async function readFactorData() {
    const rawData = await fs.readFile(FACTOR_FILE, 'utf-8');
    return JSON.parse(rawData);
}

async function getEmissionFactors(req, res) {
    try {
        const data = await readFactorData();

        res.status(200).json({
            success: true,
            data: data
        });

    } catch (error) {
        console.error('Gagal membaca faktor emisi:', error);

        res.status(500).json({
            success: false,
            message: 'Gagal mengambil data faktor emisi'
        });
    }
}

// Menghitung estimasi emisi
async function calculateEmission(req, res) {
    try {
        const { kwh, factorId } = req.body;

        // Validasi input kWh
        if (
            typeof kwh !== 'number' ||
            !Number.isFinite(kwh) ||
            kwh < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'kWh harus berupa angka dan tidak boleh negatif'
            });
        }

        // Validasi ID faktor emisi
        if (
            typeof factorId !== 'string' ||
            factorId.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: 'factorId wajib diisi'
            });
        }

        // Membaca data faktor emisi
        const data = await readFactorData();

        // Mencari faktor berdasarkan ID
        const factor = data.factors.find(
            (item) => item.id === factorId
        );

        if (!factor) {
            return res.status(404).json({
                success: false,
                message: 'Faktor emisi tidak ditemukan'
            });
        }

        // Menghitung estimasi emisi
        const emission = kwh * factor.value;

        res.status(200).json({
            success: true,
            data: {
                kwh: kwh,
                factorId: factor.id,
                factorValue: factor.value,
                unit: factor.unit,
                emission: emission,
                emissionUnit: 'kg CO2'
            }
        });

    } catch (error) {
        console.error('Gagal menghitung emisi:', error);

        res.status(500).json({
            success: false,
            message: 'Gagal menghitung estimasi emisi'
        });
    }
}

module.exports = {
    getEmissionFactors,
    calculateEmission
};
