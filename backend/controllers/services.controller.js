const ServiceCategory = require('../models/ServiceCategory.model');

// GET /api/services
const getServices = async (req, res) => {
  try {
    const services = await ServiceCategory.find().sort({ name: 1 });
    res.json({ services });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// POST /api/admin/services
const createService = async (req, res) => {
  try {
    const { name, displayName, icon, subServices } = req.body;
    if (await ServiceCategory.findOne({ name })) {
      return res.status(400).json({ message: 'Service category already exists' });
    }
    const service = await ServiceCategory.create({ name, displayName, icon, subServices: subServices || [] });
    res.status(201).json({ message: 'Service created', service });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// PUT /api/admin/services/:id
const updateService = async (req, res) => {
  try {
    const { name, displayName, icon, subServices } = req.body;
    const service = await ServiceCategory.findByIdAndUpdate(
      req.params.id,
      { name, displayName, icon, subServices },
      { new: true, runValidators: true }
    );
    if (!service) return res.status(404).json({ message: 'Service not found' });
    res.json({ message: 'Service updated', service });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// DELETE /api/admin/services/:id
const deleteService = async (req, res) => {
  try {
    await ServiceCategory.findByIdAndDelete(req.params.id);
    res.json({ message: 'Service deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getServices, createService, updateService, deleteService };
