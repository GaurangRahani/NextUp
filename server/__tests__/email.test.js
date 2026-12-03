const mockSend = jest.fn();
const mockResendConstructor = jest.fn(() => ({
  emails: {
    send: mockSend,
  },
}));

jest.mock('resend', () => ({
  Resend: mockResendConstructor,
}));

const request = require('supertest');
const app = require('../app');
const Appointment = require('../models/Appointment');
const Service = require('../models/Service');
const Business = require('../models/Business');
const StaffProfile = require('../models/StaffProfile');
const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { DEFAULT_OPERATING_HOURS } = require('../utils/hoursValidator');
const emailService = require('../utils/emailService');

describe('Module 12: Email Notifications (Decision D8, Rule R7)', () => {
  const customerId = '60d0fe4f5311236168a109aa';
  const staffUserId = '60d0fe4f5311236168a109bb';
  const businessId = '60d0fe4f5311236168a109cc';
  const serviceId = '60d0fe4f5311236168a109dd';
  const appointmentId = '60d0fe4f5311236168a109ee';

  let customerToken;
  const originalEnv = process.env;

  const getFutureDateString = (daysAhead = 10) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    while (d.getDay() === 0) {
      d.setDate(d.getDate() + 1);
    }
    return d.toISOString().split('T')[0];
  };

  const mockCustomerUser = {
    _id: customerId,
    name: 'Deep Boghara',
    email: 'deep@example.com',
    role: 'customer',
  };

  const mockBusiness = {
    _id: businessId,
    name: 'Apex Salon & Spa',
    timezone: 'Asia/Kolkata',
    operatingHours: DEFAULT_OPERATING_HOURS,
  };

  const mockService = {
    _id: serviceId,
    name: 'Haircut & Styling',
    duration: 45,
    price: 500,
    businessId,
    isActive: true,
  };

  const mockStaffProfile = {
    _id: '60d0fe4f5311236168a10911',
    userId: staffUserId,
    businessId,
    serviceIds: [serviceId],
    isActive: true,
  };

  beforeAll(() => {
    customerToken = generateToken({ id: customerId, role: 'customer' });
  });

  beforeEach(() => {
    process.env = { ...originalEnv };
    jest.clearAllMocks();
    mockSend.mockResolvedValue({ data: { id: 'email_123' }, error: null });
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  const setupBookingMocks = (futureDate, customerOverrides = {}) => {
    const customerObj = { ...mockCustomerUser, ...customerOverrides };
    jest.spyOn(User, 'findById').mockResolvedValue(customerObj);
    jest.spyOn(Business, 'findById').mockResolvedValue(mockBusiness);
    jest.spyOn(Service, 'findById').mockResolvedValue(mockService);
    jest.spyOn(StaffProfile, 'findOne').mockResolvedValue(mockStaffProfile);
    jest.spyOn(Appointment, 'find').mockResolvedValue([]);

    const createdDoc = {
      _id: appointmentId,
      customerId: customerObj._id,
      staffId: staffUserId,
      serviceId,
      businessId,
      date: new Date(futureDate),
      startTime: '10:00',
      endTime: '10:45',
      status: 'scheduled',
    };
    jest.spyOn(Appointment, 'create').mockResolvedValue(createdDoc);

    const populatedDoc = {
      ...createdDoc,
      customerId: { _id: customerObj._id, name: customerObj.name, email: customerObj.email },
      staffId: { _id: staffUserId, name: 'Rahul Sharma', email: 'rahul@nextup.com' },
      serviceId: mockService,
      businessId: { _id: businessId, name: mockBusiness.name },
    };

    jest.spyOn(Appointment, 'findById').mockReturnValue({
      populate: jest.fn().mockResolvedValue(populatedDoc),
    });

    return populatedDoc;
  };

  describe('Controller Email Triggers', () => {
    it('calls sendAppointmentConfirmation after successful POST /api/v1/appointments', async () => {
      const futureDate = getFutureDateString(10);
      setupBookingMocks(futureDate);

      const spy = jest
        .spyOn(emailService, 'sendAppointmentConfirmation')
        .mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          businessId,
          serviceId,
          staffId: staffUserId,
          date: futureDate,
          startTime: '10:00',
        });

      expect(res.status).toBe(201);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith({
        to: 'deep@example.com',
        name: 'Deep Boghara',
        service: 'Haircut & Styling',
        date: futureDate,
        startTime: '10:00',
        staffName: 'Rahul Sharma',
      });
    });

    it('calls sendCancellationNotice after PATCH /api/v1/appointments/:id/cancel', async () => {
      jest.spyOn(User, 'findById').mockResolvedValue(mockCustomerUser);
      const apptDoc = {
        _id: appointmentId,
        customerId,
        staffId: staffUserId,
        serviceId,
        businessId,
        date: new Date('2026-12-20T00:00:00.000Z'),
        startTime: '11:00',
        endTime: '11:45',
        status: 'scheduled',
        save: jest.fn().mockResolvedValue(true),
      };

      jest
        .spyOn(Appointment, 'findById')
        .mockResolvedValueOnce(apptDoc)
        .mockReturnValueOnce({
          populate: jest.fn().mockResolvedValue({
            ...apptDoc,
            status: 'cancelled',
            customerId: { _id: customerId, name: 'Deep Boghara', email: 'deep@example.com' },
            serviceId: mockService,
          }),
        });

      const spy = jest
        .spyOn(emailService, 'sendCancellationNotice')
        .mockResolvedValue();

      const res = await request(app)
        .patch(`/api/v1/appointments/${appointmentId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ reason: 'Schedule conflict' });

      expect(res.status).toBe(200);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith({
        to: 'deep@example.com',
        name: 'Deep Boghara',
        service: 'Haircut & Styling',
        date: '2026-12-20',
        startTime: '11:00',
      });
    });

    it('calls sendRescheduleNotice after PATCH /api/v1/appointments/:id/reschedule', async () => {
      const futureDate = getFutureDateString(14);
      jest.spyOn(User, 'findById').mockResolvedValue(mockCustomerUser);

      const apptDoc = {
        _id: appointmentId,
        customerId,
        staffId: staffUserId,
        serviceId,
        businessId,
        date: new Date('2026-12-10T00:00:00.000Z'),
        startTime: '10:00',
        endTime: '10:45',
        status: 'scheduled',
        save: jest.fn().mockResolvedValue(true),
      };

      jest.spyOn(Business, 'findById').mockResolvedValue(mockBusiness);
      jest.spyOn(Service, 'findById').mockResolvedValue(mockService);
      jest.spyOn(Appointment, 'find').mockResolvedValue([]);

      jest
        .spyOn(Appointment, 'findById')
        .mockResolvedValueOnce(apptDoc)
        .mockReturnValueOnce({
          populate: jest.fn().mockResolvedValue({
            ...apptDoc,
            date: new Date(futureDate),
            startTime: '14:00',
            endTime: '14:45',
            customerId: { _id: customerId, name: 'Deep Boghara', email: 'deep@example.com' },
            serviceId: mockService,
          }),
        });

      const spy = jest
        .spyOn(emailService, 'sendRescheduleNotice')
        .mockResolvedValue();

      const res = await request(app)
        .patch(`/api/v1/appointments/${appointmentId}/reschedule`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ date: futureDate, startTime: '14:00' });

      expect(res.status).toBe(200);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith({
        to: 'deep@example.com',
        name: 'Deep Boghara',
        service: 'Haircut & Styling',
        newDate: futureDate,
        newStartTime: '14:00',
      });
    });
  });

  describe('Rule R7 — Non-Blocking Failure Handling', () => {
    it('R7: Resend throws during booking -> HTTP 201 still returned (booking not rolled back)', async () => {
      process.env.EMAIL_ENABLED = 'true';
      process.env.RESEND_API_KEY = 're_test_key';
      mockSend.mockRejectedValue(new Error('Resend service unavailable'));

      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const futureDate = getFutureDateString(10);
      setupBookingMocks(futureDate);

      const res = await request(app)
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          businessId,
          serviceId,
          staffId: staffUserId,
          date: futureDate,
          startTime: '10:00',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(appointmentId);
      expect(mockSend).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalled();
    });

    it('R7: emailService rejection never breaks cancellation response (200)', async () => {
      jest.spyOn(User, 'findById').mockResolvedValue(mockCustomerUser);
      const apptDoc = {
        _id: appointmentId,
        customerId,
        staffId: staffUserId,
        serviceId,
        businessId,
        date: new Date('2026-12-20T00:00:00.000Z'),
        startTime: '11:00',
        endTime: '11:45',
        status: 'scheduled',
        save: jest.fn().mockResolvedValue(true),
      };

      jest
        .spyOn(Appointment, 'findById')
        .mockResolvedValueOnce(apptDoc)
        .mockReturnValueOnce({
          populate: jest.fn().mockResolvedValue({
            ...apptDoc,
            status: 'cancelled',
            customerId: { _id: customerId, name: 'Deep Boghara', email: 'deep@example.com' },
            serviceId: mockService,
          }),
        });

      jest
        .spyOn(emailService, 'sendCancellationNotice')
        .mockRejectedValue(new Error('Unexpected email crash'));

      const res = await request(app)
        .patch(`/api/v1/appointments/${appointmentId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ reason: 'Plans changed' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('R7: invalid email address is caught silently and booking still succeeds (201)', async () => {
      process.env.EMAIL_ENABLED = 'true';
      process.env.RESEND_API_KEY = 're_test_key';
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const futureDate = getFutureDateString(10);
      setupBookingMocks(futureDate, { email: 'not-a-valid-email' });

      const res = await request(app)
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          businessId,
          serviceId,
          staffId: staffUserId,
          date: futureDate,
          startTime: '10:00',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(mockResendConstructor).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid recipient address')
      );
    });
  });

  describe('emailService Unit Behavior (Decision D8)', () => {
    it('EMAIL_ENABLED=false logs to console and does NOT instantiate Resend', async () => {
      process.env.EMAIL_ENABLED = 'false';
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

      await emailService.sendAppointmentConfirmation({
        to: 'deep@example.com',
        name: 'Deep',
        service: 'Haircut',
        date: '2026-12-20',
        startTime: '10:00',
        staffName: 'Rahul',
      });

      expect(mockResendConstructor).not.toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('[EMAIL:DEV]')
      );
    });

    it('EMAIL_ENABLED=true sends confirmation, cancellation, and reschedule via Resend', async () => {
      process.env.EMAIL_ENABLED = 'true';
      process.env.RESEND_API_KEY = 're_live_mock';
      process.env.EMAIL_FROM = 'hello@nextup.app';

      await emailService.sendAppointmentConfirmation({
        to: 'deep@example.com',
        name: 'Deep',
        service: 'Haircut',
        date: '2026-12-20',
        startTime: '10:00',
        staffName: 'Rahul',
      });

      await emailService.sendCancellationNotice({
        to: 'deep@example.com',
        name: 'Deep',
        service: 'Haircut',
        date: '2026-12-20',
        startTime: '10:00',
      });

      await emailService.sendRescheduleNotice({
        to: 'deep@example.com',
        name: 'Deep',
        service: 'Haircut',
        newDate: '2026-12-21',
        newStartTime: '15:00',
      });

      expect(mockResendConstructor).toHaveBeenCalledTimes(3);
      expect(mockSend).toHaveBeenCalledTimes(3);
      expect(mockSend).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          from: 'hello@nextup.app',
          to: 'deep@example.com',
          subject: expect.stringContaining('Confirmed'),
        })
      );
      expect(mockSend).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          subject: expect.stringContaining('Cancelled'),
        })
      );
      expect(mockSend).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          subject: expect.stringContaining('Rescheduled'),
        })
      );
    });

    it('R7: logs error silently when Resend returns an error object without throwing', async () => {
      process.env.EMAIL_ENABLED = 'true';
      process.env.RESEND_API_KEY = 're_live_mock';
      mockSend.mockResolvedValue({ data: null, error: { message: 'Invalid API key' } });

      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        emailService.sendCancellationNotice({
          to: 'deep@example.com',
          name: 'Deep',
          service: 'Haircut',
          date: '2026-12-20',
          startTime: '10:00',
        })
      ).resolves.toBeUndefined();

      expect(errorSpy).toHaveBeenCalledWith(
        '[EMAIL:ERROR] Resend API returned an error:',
        { message: 'Invalid API key' }
      );
    });

    it('EMAIL_ENABLED=true with BREVO_API_KEY sends via Brevo HTTP API without throwing on error', async () => {
      process.env.EMAIL_ENABLED = 'true';
      process.env.BREVO_API_KEY = 'xkeysib_mock_key';
      process.env.EMAIL_FROM = 'support.teammatch@gmail.com';
      delete process.env.RESEND_API_KEY;

      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({ ok: true });

      await emailService.sendAppointmentConfirmation({
        to: 'customer@example.com',
        name: 'Customer',
        service: 'Haircut',
        date: '2026-12-20',
        startTime: '10:00',
        staffName: 'Rahul',
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.brevo.com/v3/smtp/email',
        expect.objectContaining({ method: 'POST' })
      );

      global.fetch = originalFetch;
      delete process.env.BREVO_API_KEY;
    });
  });
});
