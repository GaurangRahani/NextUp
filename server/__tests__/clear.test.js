const Appointment = require('../models/Appointment');
const QueueToken = require('../models/QueueToken');
const DailyCounter = require('../models/DailyCounter');
const Service = require('../models/Service');
const StaffProfile = require('../models/StaffProfile');
const Business = require('../models/Business');
const User = require('../models/User');
const clearDatabase = require('../scripts/clear');

describe('clearDatabase script', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('deletes all records across appointments, tokens, counters, services, staff, businesses, and users', async () => {
    jest.spyOn(Appointment, 'deleteMany').mockResolvedValue({ deletedCount: 4 });
    jest.spyOn(QueueToken, 'deleteMany').mockResolvedValue({ deletedCount: 3 });
    jest.spyOn(DailyCounter, 'deleteMany').mockResolvedValue({ deletedCount: 1 });
    jest.spyOn(Service, 'deleteMany').mockResolvedValue({ deletedCount: 5 });
    jest.spyOn(StaffProfile, 'deleteMany').mockResolvedValue({ deletedCount: 3 });
    jest.spyOn(Business, 'deleteMany').mockResolvedValue({ deletedCount: 1 });
    jest.spyOn(User, 'deleteMany').mockResolvedValue({ deletedCount: 5 });

    const summary = await clearDatabase();

    expect(Appointment.deleteMany).toHaveBeenCalledWith({});
    expect(QueueToken.deleteMany).toHaveBeenCalledWith({});
    expect(DailyCounter.deleteMany).toHaveBeenCalledWith({});
    expect(Service.deleteMany).toHaveBeenCalledWith({});
    expect(StaffProfile.deleteMany).toHaveBeenCalledWith({});
    expect(Business.deleteMany).toHaveBeenCalledWith({});
    expect(User.deleteMany).toHaveBeenCalledWith({});
    expect(summary).toEqual({
      appointments: 4,
      queueTokens: 3,
      dailyCounters: 1,
      services: 5,
      staffProfiles: 3,
      businesses: 1,
      users: 5,
    });
  });
});
