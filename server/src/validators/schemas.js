const { z } = require('zod');

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(100),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(8, 'Valid mobile number is required').max(20),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(6),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
});

const roomBookingSchema = z.object({
  roomId: z.string().min(1),
  checkInDate: z.string().min(8),
  checkOutDate: z.string().min(8),
  adults: z.coerce.number().int().min(1).max(20),
  children: z.coerce.number().int().min(0).max(15).default(0),
  guestName: z.string().min(2),
  guestEmail: z.string().email(),
  guestPhone: z.string().min(8),
  specialRequests: z.string().max(1000).optional().nullable(),
  paymentMethod: z.enum(['RAZORPAY', 'PAY_AT_PROPERTY', 'CASH', 'UPI', 'BANK_TRANSFER']).default('RAZORPAY'),
  payAdvanceOnly: z.boolean().optional().default(false),
  guests: z
    .array(
      z.object({
        fullName: z.string().min(2),
        age: z.coerce.number().int().min(0).max(120).optional(),
        idProofType: z.string().optional(),
        idProofNumber: z.string().optional(),
      })
    )
    .optional(),
});

const trekBookingSchema = z.object({
  trekId: z.string().min(1),
  trekDateId: z.string().min(1),
  participantCount: z.coerce.number().int().min(1).max(30),
  contactName: z.string().min(2),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(8),
  specialRequests: z.string().max(1000).optional().nullable(),
  paymentMethod: z.enum(['RAZORPAY', 'PAY_AT_PROPERTY', 'CASH', 'UPI', 'BANK_TRANSFER']).default('RAZORPAY'),
  participants: z
    .array(
      z.object({
        fullName: z.string().min(2),
        age: z.coerce.number().int().min(5).max(90),
        gender: z.string().optional(),
        emergencyContact: z.string().optional(),
        medicalNotes: z.string().optional(),
      })
    )
    .min(1),
});

const experienceBookingSchema = z.object({
  experienceId: z.string().min(1),
  scheduledDate: z.string().min(8),
  guestsCount: z.coerce.number().int().min(1).max(30),
  guestName: z.string().min(2),
  guestEmail: z.string().email(),
  guestPhone: z.string().min(8),
  specialRequests: z.string().max(1000).optional().nullable(),
});

const inquirySchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal('')),
  experienceType: z.string().default('Homestay'),
  message: z.string().max(1500).optional(),
});

const reviewSchema = z.object({
  guestName: z.string().min(2),
  location: z.string().max(100).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(10).max(1500),
  stayType: z.string().max(100).optional(),
});

const expenseSchema = z.object({
  title: z.string().min(2),
  category: z.string().min(2),
  amount: z.coerce.number().positive(),
  expenseDate: z.string().optional(),
  notes: z.string().optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  roomBookingSchema,
  trekBookingSchema,
  experienceBookingSchema,
  inquirySchema,
  reviewSchema,
  expenseSchema,
};
