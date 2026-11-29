const mongoose = require('mongoose');
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const { connectMongo, disconnectMongo } = require('../config/database');
const { ROLES } = require('../constants/roles');
const User = require('../models/User');

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

async function main() {
  const adminPhone = required('RESET_ADMIN_PHONE').replace(/\D/g, '');
  const adminPassword = required('RESET_ADMIN_PASSWORD');
  const instituteId = required('RESET_INSTITUTE_ID');
  const adminName = process.env.RESET_ADMIN_NAME?.trim();
  const confirmed = process.argv.includes('--confirm-permanent-delete');

  if (!mongoose.isObjectIdOrHexString(instituteId)) {
    throw new Error('RESET_INSTITUTE_ID must be a valid MongoDB ObjectId.');
  }
  if (adminPassword.length < 8) {
    throw new Error('RESET_ADMIN_PASSWORD must contain at least 8 characters.');
  }

  await connectMongo();

  const admin = await User.findOne({
    phone: adminPhone,
    instituteId,
    role: ROLES.ADMIN,
    isDeleted: false,
  });
  if (!admin) {
    throw new Error(
      `Active admin not found for ${adminPhone} in institute ${instituteId}.`,
    );
  }

  const peopleFilter = {
    instituteId,
    role: { $in: [ROLES.STUDENT, ROLES.TEACHER] },
    isDeleted: false,
  };
  const peopleCount = await User.countDocuments(peopleFilter);

  console.log(`Admin to update: ${admin.email}`);
  console.log(`People to permanently delete: ${peopleCount}`);

  if (!confirmed) {
    console.log(
      'Dry run only. Re-run with --confirm-permanent-delete to permanently delete these records.',
    );
    return;
  }

  admin.phone = adminPhone;
  if (adminName) admin.name = adminName;
  admin.passwordHash = adminPassword;
  admin.refreshTokens = [];
  await admin.save();

  const result = await User.deleteMany(peopleFilter);

  console.log(`Admin updated: ${admin.phone}`);
  console.log(
    `Students and teachers permanently deleted: ${result.deletedCount}`,
  );
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(disconnectMongo);
