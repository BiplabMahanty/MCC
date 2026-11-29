const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const { connectMongo, disconnectMongo } = require('../config/database');
const User = require('../models/User');
const { normalizePhone, isValidPhone } = require('../utils/phone');

async function main() {
  const apply = process.argv.includes('--apply');
  await connectMongo();

  const users = await User.find({ isDeleted: false })
    .select('_id name email phone')
    .lean();
  const byPhone = new Map();
  const missing = [];
  const duplicates = [];
  const updates = [];

  for (const user of users) {
    const phone = normalizePhone(user.phone);
    if (!isValidPhone(phone)) {
      missing.push({ id: user._id, name: user.name, email: user.email, phone: user.phone });
      continue;
    }
    if (byPhone.has(phone)) {
      duplicates.push({ phone, ids: [byPhone.get(phone), user._id] });
    } else {
      byPhone.set(phone, user._id);
    }
    if (phone !== user.phone) updates.push({ id: user._id, phone });
  }

  console.log(`Active users checked: ${users.length}`);
  console.log(`Phones to normalize: ${updates.length}`);
  console.log(`Users missing/invalid phones: ${missing.length}`);
  console.log(`Duplicate normalized phones: ${duplicates.length}`);

  if (missing.length || duplicates.length) {
    console.error('Resolve missing and duplicate phones before applying the unique index.');
    process.exitCode = 1;
    return;
  }

  if (!apply) {
    console.log('Dry run only. Re-run with --apply after reviewing the results.');
    return;
  }

  for (const update of updates) {
    await User.updateOne({ _id: update.id }, { $set: { phone: update.phone } });
  }
  await User.collection.createIndex(
    { phone: 1 },
    { unique: true, partialFilterExpression: { isDeleted: false } },
  );
  console.log('Phone numbers normalized and unique index created.');
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(disconnectMongo);
