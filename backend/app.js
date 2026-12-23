const express = require('express');
const cors = require('cors');

const { 
    getEmissionFactors,
    calculateEmission
} = require('./factorController');

const {
    getReadings,
    createReading,
    updateReading,
    deleteReading
} = require('./readingController');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.json());
app.use(express.static(require('path').join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Backend Aktif'
    });
});

// Endpoint untuk mendapatkan faktor emisi
app.get('/api/faktor-emisi', getEmissionFactors);

// Endpoint untuk menghitung estimasi emisi
app.post('/api/emisi', calculateEmission);

// Endpoint CRUD untuk data pemakaian listrik
app.get('/api/readings', getReadings);
app.post('/api/readings', createReading);
app.put('/api/readings/:id', updateReading);
app.delete('/api/readings/:id', deleteReading);

module.exports = app;
