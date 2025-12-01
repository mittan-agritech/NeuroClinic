import { sql, relations } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  decimal,
  jsonb,
  index,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// User storage table for Replit Auth and local auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  passwordHash: varchar("password_hash"), // for local auth (nullable for OAuth users)
  role: varchar("role", { length: 50 }).default("receptionist").notNull(), // 'doctor' or 'receptionist'
  authMethod: varchar("auth_method", { length: 50 }).default("local"), // 'local' or 'oauth'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Patients table
export const patients = pgTable("patients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientCode: varchar("patient_code", { length: 20 }).unique().notNull(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  profileImageUrl: text("profile_image_url"), // Base64 encoded image or URL
  gender: varchar("gender", { length: 20 }),
  dateOfBirth: date("date_of_birth"),
  maritalStatus: varchar("marital_status", { length: 50 }),
  primaryPhone: varchar("primary_phone", { length: 20 }).notNull(),
  alternatePhone: varchar("alternate_phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  addressLine1: text("address_line1"),
  addressLine2: text("address_line2"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  pincode: varchar("pincode", { length: 10 }),
  govtIdType: varchar("govt_id_type", { length: 50 }),
  govtIdNumber: varchar("govt_id_number", { length: 100 }),
  heightCm: decimal("height_cm", { precision: 5, scale: 2 }),
  weightKg: decimal("weight_kg", { precision: 5, scale: 2 }),
  bloodGroup: varchar("blood_group", { length: 10 }),
  chronicConditions: text("chronic_conditions").array(),
  allergies: text("allergies").array(),
  pastSurgeries: text("past_surgeries").array(),
  familyHistory: text("family_history"),
  preferredContactMode: varchar("preferred_contact_mode", { length: 50 }),
  whatsappNumber: varchar("whatsapp_number", { length: 20 }),
  timePreference: varchar("time_preference", { length: 100 }),
  createdByUserId: varchar("created_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Visit types and statuses
export const visitTypes = ["In-clinic", "Video", "Telephonic"] as const;
export const visitStatuses = [
  "Scheduled",
  "Waiting",
  "In Consultation",
  "Completed",
  "Follow-up Due",
  "Cancelled",
  "No-show",
] as const;

// Test record type
export const testRecordSchema = z.object({
  testName: z.string(),
  testType: z.string().optional(),
  date: z.string().optional(),
  labName: z.string().optional(),
});

// Attachment type
export const attachmentSchema = z.object({
  fileUrl: z.string(),
  fileType: z.string(),
  label: z.string().optional(),
  uploadedAt: z.string(),
});

// Medication Library (Master list managed by doctor)
export const medicationLibrary = pgTable("medication_library", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  drugName: varchar("drug_name", { length: 255 }).notNull(),
  strength: varchar("strength", { length: 100 }),
  form: varchar("form", { length: 100 }),
  route: varchar("route", { length: 100 }),
  commonDosages: text("common_dosages").array(), // e.g., ["250mg", "500mg"]
  commonFrequencies: text("common_frequencies").array(), // e.g., ["Once daily", "Twice daily"]
  createdByUserId: varchar("created_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Medication type (used in visits)
export const medicationSchema = z.object({
  id: z.string().optional(), // Reference to medication library
  drugName: z.string(),
  strength: z.string().optional(),
  form: z.string().optional(),
  dose: z.string().optional(),
  frequency: z.string().optional(),
  route: z.string().optional(),
  durationDays: z.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  specialInstructions: z.string().optional(),
});

// Test Library (Master list managed by doctor)
export const testLibrary = pgTable("test_library", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testName: varchar("test_name", { length: 255 }).notNull(),
  testType: varchar("test_type", { length: 100 }), // e.g., Blood, Imaging, ECG, etc.
  unit: varchar("unit", { length: 100 }), // e.g., mg/dL, mmol/L
  normalRangeLow: varchar("normal_range_low", { length: 100 }),
  normalRangeHigh: varchar("normal_range_high", { length: 100 }),
  commonValues: text("common_values").array(), // e.g., ["100", "200", "300"]
  description: text("description"),
  createdByUserId: varchar("created_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Settings table (Doctor clinic settings)
export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Test prescription type (used in visits)
export const testPrescriptionSchema = z.object({
  id: z.string().optional(), // Reference to test library
  testName: z.string(),
  testType: z.string().optional(),
  unit: z.string().optional(),
  normalRangeLow: z.string().optional(),
  normalRangeHigh: z.string().optional(),
  priority: z.enum(["Routine", "Urgent"]).optional(),
  notes: z.string().optional(),
});

// Visits table
export const visits = pgTable("visits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  visitDate: timestamp("visit_date").notNull(),
  visitType: varchar("visit_type", { length: 50 }).notNull(),
  status: varchar("status", { length: 50 }).default("Scheduled").notNull(),
  chiefComplaint: text("chief_complaint"),
  historyOfPresentIllness: text("history_of_present_illness"),
  neurologicalExamination: text("neurological_examination"),
  provisionalDiagnosis: text("provisional_diagnosis"),
  finalDiagnosis: text("final_diagnosis"),
  diagnosisTags: text("diagnosis_tags").array(),
  testsAdvised: jsonb("tests_advised").$type<z.infer<typeof testPrescriptionSchema>[]>(),
  testsDone: jsonb("tests_done").$type<z.infer<typeof testRecordSchema>[]>(),
  attachments: jsonb("attachments").$type<z.infer<typeof attachmentSchema>[]>(),
  consultationNotes: text("consultation_notes"),
  plan: text("plan"),
  isFollowupVisit: boolean("is_followup_visit").default(false),
  linkedFirstVisitId: varchar("linked_first_visit_id"),
  nextVisitDate: date("next_visit_date"),
  followupInstructions: text("followup_instructions"),
  medications: jsonb("medications").$type<z.infer<typeof medicationSchema>[]>(),
  cancellationReason: text("cancellation_reason"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment types and statuses
export const paymentTypes = [
  "Consultation",
  "Procedure",
  "Surgery advance",
  "Other",
] as const;
export const paymentModes = ["UPI", "Cash", "Card", "Other"] as const;
export const paymentStatuses = [
  "Not required",
  "Pending",
  "Paid",
  "Partially Paid",
  "Refunded",
] as const;
export const upiApps = ["GPay", "PhonePe", "Paytm", "Other"] as const;

// Payments table
export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").references(() => visits.id).notNull(),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).default("2000").notNull(),
  currency: varchar("currency", { length: 10 }).default("INR").notNull(),
  paymentType: varchar("payment_type", { length: 50 }).default("Consultation"),
  paymentMode: varchar("payment_mode", { length: 50 }),
  paymentStatus: varchar("payment_status", { length: 50 }).default("Pending").notNull(),
  upiApp: varchar("upi_app", { length: 50 }),
  transactionReference: varchar("transaction_reference", { length: 255 }),
  paymentDate: timestamp("payment_date"),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tele-consult request statuses
export const teleConsultStatuses = [
  "Requested",
  "Approved",
  "Rescheduled by Doctor",
  "Completed",
  "Cancelled by Patient",
  "Cancelled by Doctor",
] as const;
export const teleConsultModes = ["Video", "Phone"] as const;
export const teleConsultSources = ["Public form", "Staff"] as const;

// Tele-consult requests table
export const teleConsultRequests = pgTable("tele_consult_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  requestSource: varchar("request_source", { length: 50 }).default("Staff"),
  requestedDate: timestamp("requested_date").defaultNow(),
  preferredDate: date("preferred_date"),
  preferredTimeSlot: varchar("preferred_time_slot", { length: 100 }),
  preferredMode: varchar("preferred_mode", { length: 50 }).default("Video"),
  status: varchar("status", { length: 50 }).default("Requested").notNull(),
  confirmedDatetime: timestamp("confirmed_datetime"),
  consultChannel: varchar("consult_channel", { length: 100 }),
  meetingLink: text("meeting_link"),
  callInstructions: text("call_instructions"),
  linkedVisitId: varchar("linked_visit_id").references(() => visits.id),
  notesInternal: text("notes_internal"),
  cancellationReason: text("cancellation_reason"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  createdPatients: many(patients),
}));

export const patientsRelations = relations(patients, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [patients.createdByUserId],
    references: [users.id],
  }),
  visits: many(visits),
  payments: many(payments),
  teleConsultRequests: many(teleConsultRequests),
}));

export const visitsRelations = relations(visits, ({ one, many }) => ({
  patient: one(patients, {
    fields: [visits.patientId],
    references: [patients.id],
  }),
  linkedFirstVisit: one(visits, {
    fields: [visits.linkedFirstVisitId],
    references: [visits.id],
    relationName: "linkedVisit",
  }),
  followupVisits: many(visits, { relationName: "linkedVisit" }),
  payments: many(payments),
  teleConsultRequest: one(teleConsultRequests),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  visit: one(visits, {
    fields: [payments.visitId],
    references: [visits.id],
  }),
  patient: one(patients, {
    fields: [payments.patientId],
    references: [patients.id],
  }),
}));

export const teleConsultRequestsRelations = relations(
  teleConsultRequests,
  ({ one }) => ({
    patient: one(patients, {
      fields: [teleConsultRequests.patientId],
      references: [patients.id],
    }),
    linkedVisit: one(visits, {
      fields: [teleConsultRequests.linkedVisitId],
      references: [visits.id],
    }),
  })
);

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPatientSchema = createInsertSchema(patients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVisitSchema = createInsertSchema(visits)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    visitDate: z.union([z.string(), z.date()]).transform((val) => 
      typeof val === 'string' ? new Date(val) : val
    ),
    nextVisitDate: z.union([z.string(), z.date(), z.null(), z.undefined()]).optional().transform((val) =>
      val ? (typeof val === 'string' ? val.split('T')[0] : val) : undefined
    ),
  });

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTeleConsultRequestSchema = createInsertSchema(
  teleConsultRequests
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Patient = typeof patients.$inferSelect;
export type InsertPatient = z.infer<typeof insertPatientSchema>;

export type Visit = typeof visits.$inferSelect;
export type InsertVisit = z.infer<typeof insertVisitSchema>;

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;

export type TeleConsultRequest = typeof teleConsultRequests.$inferSelect;
export type InsertTeleConsultRequest = z.infer<typeof insertTeleConsultRequestSchema>;

export type TestRecord = z.infer<typeof testRecordSchema>;
export type Attachment = z.infer<typeof attachmentSchema>;
export type Medication = z.infer<typeof medicationSchema>;
export type TestPrescription = z.infer<typeof testPrescriptionSchema>;
export type MedicationLibraryItem = typeof medicationLibrary.$inferSelect;
export const insertMedicationLibrarySchema = createInsertSchema(medicationLibrary).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertMedicationLibrary = z.infer<typeof insertMedicationLibrarySchema>;
export type TestLibraryItem = typeof testLibrary.$inferSelect;
export const insertTestLibrarySchema = createInsertSchema(testLibrary).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertTestLibrary = z.infer<typeof insertTestLibrarySchema>;
