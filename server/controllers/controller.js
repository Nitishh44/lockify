const Password = require('../model/passwordModel');
const CryptoJS = require('crypto-js');
const mongoose = require('mongoose');

// CREATE password
exports.create = async (req, res) => {
  try {
    if (!req.session.user) {
      return res.redirect('/login');
    }

    const encryptedPassword = CryptoJS.AES.encrypt(
      req.body.password,
      process.env.ENCRYPTION_KEY
    ).toString();

    const entry = new Password({
      userId: req.session.user.id,
      purpose: req.body.purpose,
      email: req.body.email,
      username: req.body.username,
      password: encryptedPassword,
      status: req.body.status
    });

    await entry.save();
    res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error saving password');
  }
};

// GET passwords (dashboard)
exports.find = async (req, res) => {
  try {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const data = await Password.find({
      userId: req.session.user.id
    }).select('-password');

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
};

// UPDATE (ownership check + allowlisted fields + encryption)
exports.update = async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid entry ID' });
    }

    const updateFields = {};
    ['purpose', 'email', 'username', 'status'].forEach((field) => {
      if (req.body[field] !== undefined) {
        updateFields[field] = req.body[field];
      }
    });

    if (typeof req.body.password === 'string' && req.body.password.trim() !== '') {
      updateFields.password = CryptoJS.AES.encrypt(
        req.body.password,
        process.env.ENCRYPTION_KEY
      ).toString();
    }

    const data = await Password.findOneAndUpdate(
      { _id: id, userId: req.session.user.id },
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('-password');

    if (!data) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Update error' });
  }
};

// DELETE (ownership check)
exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid entry ID' });
    }

    const deleted = await Password.findOneAndDelete({
      _id: id,
      userId: req.session.user.id
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    res.json({ message: 'Entry deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Delete error' });
  }
};

// SHOW decrypted password (ownership check)
exports.showPassword = async (req, res) => {
  try {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid entry ID' });
    }

    const entry = await Password.findOne({
      _id: req.params.id,
      userId: req.session.user.id
    });

    if (!entry) {
      return res.status(404).json({ error: 'Not found' });
    }

    const bytes = CryptoJS.AES.decrypt(
      entry.password,
      process.env.ENCRYPTION_KEY
    );

    const originalPassword = bytes.toString(CryptoJS.enc.Utf8);
    res.json({ password: originalPassword });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error decrypting' });
  }
};