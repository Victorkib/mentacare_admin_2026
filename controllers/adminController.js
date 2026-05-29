import asyncHandler from '../middleware/asyncHandler.js';
import bcrypt from 'bcryptjs';
import { adminRepository } from '../repositories/adminRepository.js';

// @desc    Register a new admin
// @route   POST /api/admins
// @access  Private/SuperAdmin
const registerAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, role, permissions } = req.body;

  const existingAdmin = await adminRepository.findByEmail(email);
  if (existingAdmin) {
    res.status(400);
    throw new Error('Admin already exists');
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  const now = new Date().toISOString();

  const created = await adminRepository.createAdmin({
    name,
    email,
    password: hashedPassword,
    role: role || 'admin',
    permissions: permissions || [],
    createdAt: now,
    updatedAt: now,
  });

  const { password: _, ...adminWithoutPassword } = created;
  res.status(201).json(adminWithoutPassword);
});

// @desc    Get all admins
// @route   GET /api/admins
// @access  Private/Admin
const getAdmins = asyncHandler(async (req, res) => {
  const admins = await adminRepository.listAll().catch((e) => {
    console.error('Error fetching admins:', e);
    return [];
  });
  const sanitized = admins.map(({ password: _, ...rest }) => rest);
  res.json(sanitized);
});

// @desc    Get admin by ID
// @route   GET /api/admins/:id
// @access  Private/Admin
const getAdminById = asyncHandler(async (req, res) => {
  const admin = await adminRepository.findById(req.params.id);
  if (!admin) {
    res.status(404);
    throw new Error('Admin not found');
  }
  const { password: _, ...adminWithoutPassword } = admin;
  res.json(adminWithoutPassword);
});

// @desc    Update admin
// @route   PUT /api/admins/:id
// @access  Private/Admin
const updateAdmin = asyncHandler(async (req, res) => {
  const current = await adminRepository.findById(req.params.id);
  if (!current) {
    res.status(404);
    throw new Error('Admin not found');
  }

  const updateData = {};

  if (req.body.name !== undefined) updateData.name = req.body.name;
  if (req.body.email !== undefined) {
    const existingAdmin = await adminRepository.findByEmail(req.body.email).catch((e) => {
      console.error('Error checking admin email:', e);
      return null;
    });
    if (existingAdmin && String(existingAdmin._id) !== String(current._id)) {
      res.status(400);
      throw new Error('Email already in use by another admin');
    }
    updateData.email = req.body.email;
  }
  if (req.body.role !== undefined) updateData.role = req.body.role;
  if (req.body.permissions !== undefined) updateData.permissions = req.body.permissions;
  if (req.body.password !== undefined) {
    const salt = await bcrypt.genSalt(10);
    updateData.password = await bcrypt.hash(req.body.password, salt);
  }

  updateData.updatedAt = new Date().toISOString();

  const updated = await adminRepository.updateAdminById(req.params.id, updateData);
  if (!updated) {
    res.status(404);
    throw new Error('Admin not found');
  }

  const { password: _, ...adminWithoutPassword } = updated;
  res.json(adminWithoutPassword);
});

// @desc    Delete admin
// @route   DELETE /api/admins/:id
// @access  Private/SuperAdmin
const deleteAdmin = asyncHandler(async (req, res) => {
  const ok = await adminRepository.deleteAdminById(req.params.id);
  if (!ok) {
    res.status(404);
    throw new Error('Admin not found');
  }
  res.json({ message: 'Admin removed' });
});

export { registerAdmin, getAdmins, getAdminById, updateAdmin, deleteAdmin };
