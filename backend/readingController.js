const storage = require('./storageAdapter');
const { validateReading } = require('./validation');

// GET: Mengambil seluruh data pemakaian listrik
async function getReadings(req, res) {
    try {
        const readings = await storage.getAll();

        res.status(200).json({
            success: true,
            data: readings
        });
    } catch (error) {
        console.error('Gagal mengambil data:', error);

        res.status(500).json({
            success: false,
            message: 'Gagal mengambil data pemakaian listrik'
        });
    }
}

// POST: Menambahkan data pemakaian listrik
async function createReading(req, res) {
    try {
        const errors = validateReading(req.body);

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                errors: errors
            });
        }

        const newReading = await storage.create({
            unit: req.body.unit,
            month: req.body.month,
            kwh: req.body.kwh
        });

        res.status(201).json({
            success: true,
            message: 'Data berhasil ditambahkan',
            data: newReading
        });
    } catch (error) {
        console.error('Gagal menambahkan data:', error);

        res.status(500).json({
            success: false,
            message: 'Gagal menambahkan data pemakaian listrik'
        });
    }
}

// PUT: Memperbarui data pemakaian listrik
async function updateReading(req, res) {
    try {
        const errors = validateReading(req.body);

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                errors: errors
            });
        }

        const updatedReading = await storage.update(
            req.params.id,
            {
                unit: req.body.unit,
                month: req.body.month,
                kwh: req.body.kwh
            }
        );

        if (!updatedReading) {
            return res.status(404).json({
                success: false,
                message: 'Data pemakaian listrik tidak ditemukan'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Data berhasil diperbarui',
            data: updatedReading
        });
    } catch (error) {
        console.error('Gagal memperbarui data:', error);

        res.status(500).json({
            success: false,
            message: 'Gagal memperbarui data pemakaian listrik'
        });
    }
}

// DELETE: Menghapus data pemakaian listrik
async function deleteReading(req, res) {
    try {
        const deleted = await storage.remove(req.params.id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: 'Data pemakaian listrik tidak ditemukan'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Data berhasil dihapus'
        });
    } catch (error) {
        console.error('Gagal menghapus data:', error);

        res.status(500).json({
            success: false,
            message: 'Gagal menghapus data pemakaian listrik'
        });
    }
}

module.exports = {
    getReadings,
    createReading,
    updateReading,
    deleteReading
};
