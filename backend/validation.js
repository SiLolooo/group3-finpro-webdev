function validateReading(data) {
    const errors = [];

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return ['Data harus berupa objek'];
    }

    // Validasi unit
    if (data.unit !== 'kWh') {
        errors.push('Unit harus berupa kWh');
    }

    // Validasi month
    if (
        typeof data.month !== 'string' ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(data.month)
    ) {
        errors.push('Month harus menggunakan format YYYY-MM');
    }

    // Validasi kWh
    if (
        typeof data.kwh !== 'number' ||
        !Number.isFinite(data.kwh) ||
        data.kwh < 0
    ) {
        errors.push('kWh harus berupa angka dan tidak boleh negatif');
    }

    return errors;
}

module.exports = {
    validateReading
};
