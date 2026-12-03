require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const QueueToken = require('../models/QueueToken');
const DailyCounter = require('../models/DailyCounter');
const Service = require('../models/Service');
const StaffProfile = require('../models/StaffProfile');
const Business = require('../models/Business');
const User = require('../models/User');

/**
 * Remove all appointments, queue tokens, daily counters, services,
 * staff profiles, businesses, and users from the database.
 */
const clearDatabase = async () => {
  const [
    appointments,
    queueTokens,
    dailyCounters,
    services,
    staffProfiles,
    businesses,
    users,
  ] = await Promise.all([
    Appointment.deleteMany({}),
    QueueToken.deleteMany({}),
    DailyCounter.deleteMany({}),
    Service.deleteMany({}),
    StaffProfile.deleteMany({}),
    Business.deleteMany({}),
    User.deleteMany({}),
  ]);

  const summary = {
    appointments: appointments?.deletedCount || 0,
    queueTokens: queueTokens?.deletedCount || 0,
    dailyCounters: dailyCounters?.deletedCount || 0,
    services: services?.deletedCount || 0,
    staffProfiles: staffProfiles?.deletedCount || 0,
    businesses: businesses?.deletedCount || 0,
    users: users?.deletedCount || 0,
  };

  console.log('Database cleared successfully:', summary);
  return summary;
};

if (require.main === module) {
  const mongoUri = process.argv[2] || process.env.MONGO_URI;
  if (!mongoUri) {
    console.error(
      'Missing MONGO_URI. Pass it as an argument (`node scripts/clear.js "<MONGO_URI>"`) or set MONGO_URI in server/.env.'
    );
    process.exit(1);
  }

  mongoose
    .connect(mongoUri)
    .then(async () => {
      await clearDatabase();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Clear database error:', err);
      process.exit(1);
    });
}

module.exports = clearDatabase;
