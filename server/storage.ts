import {
  users,
  patients,
  visits,
  payments,
  teleConsultRequests,
  medicationLibrary,
  testLibrary,
  settings,
  type User,
  type UpsertUser,
  type Patient,
  type InsertPatient,
  type Visit,
  type InsertVisit,
  type Payment,
  type InsertPayment,
  type TeleConsultRequest,
  type InsertTeleConsultRequest,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc, or, ilike, sql, ne } from "drizzle-orm";
import { startOfDay, endOfDay, addDays } from "date-fns";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createLocalUser(user: Partial<User> & { email: string; passwordHash: string; role: string; authMethod: string }): Promise<User>;
  
  // Patient operations
  getPatients(): Promise<(Patient & { lastVisit?: Visit })[]>;
  getPatient(id: string): Promise<(Patient & { visits: (Visit & { payment?: Payment })[]; teleConsultRequests: TeleConsultRequest[] }) | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  updatePatient(id: string, patient: Partial<InsertPatient>): Promise<Patient>;
  deletePatient(id: string): Promise<void>;
  searchPatients(query: string): Promise<Patient[]>;
  
  // Visit operations
  getVisits(): Promise<(Visit & { patient: Patient; payment?: Payment })[]>;
  getVisit(id: string): Promise<(Visit & { patient: Patient; payment?: Payment }) | undefined>;
  getVisitsByPatient(patientId: string): Promise<(Visit & { payment?: Payment })[]>;
  getTodayVisits(): Promise<(Visit & { patient: Patient; payment?: Payment })[]>;
  createVisit(visit: InsertVisit): Promise<Visit>;
  updateVisit(id: string, visit: Partial<InsertVisit>): Promise<Visit>;
  deleteVisit(id: string): Promise<void>;
  
  // Payment operations
  getPaymentByVisit(visitId: string): Promise<Payment | undefined>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: string, payment: Partial<InsertPayment>): Promise<Payment>;
  
  // TeleConsultRequest operations
  getTeleConsultRequests(): Promise<(TeleConsultRequest & { patient: Patient })[]>;
  getTeleConsultRequestsByPatient(patientId: string): Promise<TeleConsultRequest[]>;
  createTeleConsultRequest(request: InsertTeleConsultRequest): Promise<TeleConsultRequest>;
  updateTeleConsultRequest(id: string, request: Partial<InsertTeleConsultRequest>): Promise<TeleConsultRequest>;
  
  // Dashboard operations
  getDashboardData(): Promise<{
    todayVisits: (Visit & { patient: Patient; payment?: Payment })[];
    tomorrowRevisits: (Patient & { nextVisit?: Visit })[];
    tomorrowTeleConsults: number;
    stats: {
      totalVisitsToday: number;
      pendingPayments: number;
      teleConsultsToday: number;
      totalPatients: number;
      malePatients: number;
      femalePatients: number;
      avgPatientAge: number;
    };
    analytics: {
      topDiagnosis: Array<{ tag: string; count: number }>;
      topMedications: Array<{ name: string; count: number }>;
    };
  }>;
  
  // Diagnosis tags
  getDiagnosisTags(): Promise<string[]>;

  // Analytics operations
  getAnalytics(startDate: Date, endDate: Date): Promise<any>;

  // Medication Library operations
  getMedicationLibrary(): Promise<any[]>;
  createMedicationLibraryItem(medication: any): Promise<any>;
  updateMedicationLibraryItem(id: string, medication: any): Promise<any>;
  deleteMedicationLibraryItem(id: string): Promise<void>;

  // Test Library operations
  getTestLibrary(): Promise<any[]>;
  createTestLibraryItem(test: any): Promise<any>;
  updateTestLibraryItem(id: string, test: any): Promise<any>;
  deleteTestLibraryItem(id: string): Promise<void>;

  // Settings operations
  getSetting(key: string): Promise<string | undefined>;
  updateSetting(key: string, value: string, description?: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createLocalUser(userData: Partial<User> & { email: string; passwordHash: string; role: string; authMethod: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        email: userData.email,
        passwordHash: userData.passwordHash,
        role: userData.role,
        authMethod: userData.authMethod,
        firstName: userData.firstName,
        lastName: userData.lastName,
        profileImageUrl: userData.profileImageUrl,
      })
      .returning();
    return user;
  }

  // Patient operations
  async getPatients(): Promise<(Patient & { lastVisit?: Visit })[]> {
    const allPatients = await db.select().from(patients).orderBy(desc(patients.createdAt));
    
    const patientsWithVisits = await Promise.all(
      allPatients.map(async (patient) => {
        const [lastVisit] = await db
          .select()
          .from(visits)
          .where(eq(visits.patientId, patient.id))
          .orderBy(desc(visits.visitDate))
          .limit(1);
        return { ...patient, lastVisit };
      })
    );
    
    return patientsWithVisits;
  }

  async getPatient(id: string): Promise<(Patient & { visits: (Visit & { payment?: Payment })[]; teleConsultRequests: TeleConsultRequest[] }) | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    if (!patient) return undefined;

    const patientVisits = await db
      .select()
      .from(visits)
      .where(eq(visits.patientId, id))
      .orderBy(desc(visits.visitDate));

    const visitsWithPayments = await Promise.all(
      patientVisits.map(async (visit) => {
        const [payment] = await db
          .select()
          .from(payments)
          .where(eq(payments.visitId, visit.id));
        return { ...visit, payment };
      })
    );

    const patientTeleConsults = await db
      .select()
      .from(teleConsultRequests)
      .where(eq(teleConsultRequests.patientId, id))
      .orderBy(desc(teleConsultRequests.createdAt));

    return {
      ...patient,
      visits: visitsWithPayments,
      teleConsultRequests: patientTeleConsults,
    };
  }

  async createPatient(patient: InsertPatient): Promise<Patient> {
    const [newPatient] = await db.insert(patients).values(patient).returning();
    return newPatient;
  }

  async updatePatient(id: string, patient: Partial<InsertPatient>): Promise<Patient> {
    const [updated] = await db
      .update(patients)
      .set({ ...patient, updatedAt: new Date() })
      .where(eq(patients.id, id))
      .returning();
    return updated;
  }

  async deletePatient(id: string): Promise<void> {
    // Get all visits for this patient
    const patientVisits = await db
      .select()
      .from(visits)
      .where(eq(visits.patientId, id));

    // Delete all payments for those visits
    for (const visit of patientVisits) {
      await db.delete(payments).where(eq(payments.visitId, visit.id));
    }

    // Delete all visits (also handles visits that might be linked to other visits)
    await db.delete(visits).where(eq(visits.patientId, id));

    // Delete all tele-consult requests for this patient
    await db
      .delete(teleConsultRequests)
      .where(eq(teleConsultRequests.patientId, id));

    // Finally delete the patient
    await db.delete(patients).where(eq(patients.id, id));
  }

  async searchPatients(query: string): Promise<Patient[]> {
    return await db
      .select()
      .from(patients)
      .where(
        or(
          ilike(patients.fullName, `%${query}%`),
          ilike(patients.patientCode, `%${query}%`),
          ilike(patients.primaryPhone, `%${query}%`)
        )
      )
      .limit(20);
  }

  // Visit operations
  async getVisits(): Promise<(Visit & { patient: Patient; payment?: Payment })[]> {
    const allVisits = await db
      .select()
      .from(visits)
      .orderBy(desc(visits.visitDate));

    return await Promise.all(
      allVisits.map(async (visit) => {
        const [patient] = await db
          .select()
          .from(patients)
          .where(eq(patients.id, visit.patientId));
        const [payment] = await db
          .select()
          .from(payments)
          .where(eq(payments.visitId, visit.id));
        return { ...visit, patient, payment };
      })
    );
  }

  async getVisit(id: string): Promise<(Visit & { patient: Patient; payment?: Payment }) | undefined> {
    const [visit] = await db.select().from(visits).where(eq(visits.id, id));
    if (!visit) return undefined;

    const [patient] = await db
      .select()
      .from(patients)
      .where(eq(patients.id, visit.patientId));

    const [payment] = await db
      .select()
      .from(payments)
      .where(eq(payments.visitId, id));

    return { ...visit, patient, payment };
  }

  async getVisitsByPatient(patientId: string): Promise<(Visit & { payment?: Payment })[]> {
    const patientVisits = await db
      .select()
      .from(visits)
      .where(eq(visits.patientId, patientId))
      .orderBy(desc(visits.visitDate));

    return await Promise.all(
      patientVisits.map(async (visit) => {
        const [payment] = await db
          .select()
          .from(payments)
          .where(eq(payments.visitId, visit.id));
        return { ...visit, payment };
      })
    );
  }

  async getTodayVisits(): Promise<(Visit & { patient: Patient; payment?: Payment })[]> {
    const today = new Date();
    const start = startOfDay(today);
    const end = endOfDay(today);

    const todayVisits = await db
      .select()
      .from(visits)
      .where(
        and(
          gte(visits.visitDate, start),
          lte(visits.visitDate, end)
        )
      )
      .orderBy(visits.visitDate);

    return await Promise.all(
      todayVisits.map(async (visit) => {
        const [patient] = await db
          .select()
          .from(patients)
          .where(eq(patients.id, visit.patientId));
        const [payment] = await db
          .select()
          .from(payments)
          .where(eq(payments.visitId, visit.id));
        return { ...visit, patient, payment };
      })
    );
  }

  async createVisit(visit: InsertVisit): Promise<Visit> {
    const [newVisit] = await db.insert(visits).values(visit).returning();
    return newVisit;
  }

  async updateVisit(id: string, visit: Partial<InsertVisit>): Promise<Visit> {
    const [updated] = await db
      .update(visits)
      .set({ ...visit, updatedAt: new Date() })
      .where(eq(visits.id, id))
      .returning();
    return updated;
  }

  async deleteVisit(id: string): Promise<void> {
    // Delete associated payment first
    await db.delete(payments).where(eq(payments.visitId, id));
    
    // Delete any tele-consult requests linked to this visit
    await db.delete(teleConsultRequests).where(eq(teleConsultRequests.linkedVisitId, id));
    
    // Delete any follow-up visits (where linkedFirstVisitId points to this visit)
    await db.delete(visits).where(eq(visits.linkedFirstVisitId, id));
    
    // Finally delete the visit itself
    await db.delete(visits).where(eq(visits.id, id));
  }

  // Payment operations
  async getPaymentByVisit(visitId: string): Promise<Payment | undefined> {
    const [payment] = await db
      .select()
      .from(payments)
      .where(eq(payments.visitId, visitId));
    return payment;
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    return newPayment;
  }

  async updatePayment(id: string, payment: Partial<InsertPayment>): Promise<Payment> {
    const [updated] = await db
      .update(payments)
      .set({ ...payment, updatedAt: new Date() })
      .where(eq(payments.id, id))
      .returning();
    return updated;
  }

  // TeleConsultRequest operations
  async getTeleConsultRequests(): Promise<(TeleConsultRequest & { patient: Patient })[]> {
    const requests = await db
      .select()
      .from(teleConsultRequests)
      .orderBy(desc(teleConsultRequests.createdAt));

    return await Promise.all(
      requests.map(async (request) => {
        const [patient] = await db
          .select()
          .from(patients)
          .where(eq(patients.id, request.patientId));
        return { ...request, patient };
      })
    );
  }

  async getTeleConsultRequestsByPatient(patientId: string): Promise<TeleConsultRequest[]> {
    return await db
      .select()
      .from(teleConsultRequests)
      .where(eq(teleConsultRequests.patientId, patientId))
      .orderBy(desc(teleConsultRequests.createdAt));
  }

  async createTeleConsultRequest(request: InsertTeleConsultRequest): Promise<TeleConsultRequest> {
    const [newRequest] = await db.insert(teleConsultRequests).values(request).returning();
    return newRequest;
  }

  async updateTeleConsultRequest(id: string, request: Partial<InsertTeleConsultRequest>): Promise<TeleConsultRequest> {
    // First, get the existing tele-consult to check if it has a linked visit
    const [existingRequest] = await db
      .select()
      .from(teleConsultRequests)
      .where(eq(teleConsultRequests.id, id));

    // If status is being changed to a cancellation status, update any related visits
    if (
      request.status &&
      (request.status === "Cancelled by Patient" || request.status === "Cancelled by Doctor")
    ) {
      // First try to update by linkedVisitId if it exists
      if (existingRequest?.linkedVisitId) {
        await db
          .update(visits)
          .set({ status: "Cancelled", cancellationReason: request.cancellationReason as string || "Tele-consultation cancelled", updatedAt: new Date() })
          .where(eq(visits.id, existingRequest.linkedVisitId));
      } else if (existingRequest?.patientId && existingRequest?.confirmedDatetime) {
        // If no linkedVisitId, find visits on the same date for this patient and cancel them
        const visitDate = new Date(existingRequest.confirmedDatetime);
        const dayStart = startOfDay(visitDate);
        const dayEnd = endOfDay(visitDate);
        
        await db
          .update(visits)
          .set({ status: "Cancelled", cancellationReason: request.cancellationReason as string || "Tele-consultation cancelled", updatedAt: new Date() })
          .where(
            and(
              eq(visits.patientId, existingRequest.patientId),
              gte(visits.visitDate, dayStart),
              lte(visits.visitDate, dayEnd),
              ne(visits.status, "Cancelled")
            )
          );
      }
    }

    const [updated] = await db
      .update(teleConsultRequests)
      .set({ ...request, updatedAt: new Date() })
      .where(eq(teleConsultRequests.id, id))
      .returning();
    return updated;
  }

  // Dashboard operations
  async getDashboardData() {
    // Convert current time to IST for proper date comparisons
    const now = new Date();
    const istNow = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
    
    const todayIST = startOfDay(istNow);
    const tomorrowIST = endOfDay(addDays(istNow, 1));
    const tomorrowStart = startOfDay(addDays(istNow, 1));
    const tomorrowEnd = endOfDay(addDays(istNow, 1));

    // Today's visits
    const todayVisits = await db
      .select()
      .from(visits)
      .where(
        and(
          gte(visits.visitDate, todayIST),
          lte(visits.visitDate, tomorrowIST)
        )
      )
      .orderBy(visits.visitDate);

    const enrichedTodayVisits = await Promise.all(
      todayVisits.map(async (visit) => {
        const [patient] = await db.select().from(patients).where(eq(patients.id, visit.patientId));
        const [payment] = await db.select().from(payments).where(eq(payments.visitId, visit.id));
        return { ...visit, patient, payment };
      })
    );

    // Tomorrow's visits
    const tomorrowVisits = await db
      .select()
      .from(visits)
      .where(and(gte(visits.visitDate, tomorrowStart), lte(visits.visitDate, tomorrowEnd)))
      .orderBy(visits.visitDate);

    const tomorrowRevisits = await Promise.all(
      tomorrowVisits.map(async (visit) => {
        const [patient] = await db.select().from(patients).where(eq(patients.id, visit.patientId));
        return { ...patient, nextVisit: visit };
      })
    );

    // Get today's date as string for comparison (YYYY-MM-DD format)
    const todayStr = todayIST.toISOString().split('T')[0];
    const tomorrowStr = tomorrowStart.toISOString().split('T')[0];

    // Today's tele-consults - use raw SQL for date comparison
    const todayTeleConsults = await db
      .select()
      .from(teleConsultRequests)
      .where(
        and(
          or(
            eq(teleConsultRequests.status, "Approved"),
            eq(teleConsultRequests.status, "Requested")
          ),
          sql`${teleConsultRequests.preferredDate}::text LIKE ${todayStr + '%'}`
        )
      );

    // Tomorrow's tele-consults
    const tomorrowTeleConsultsData = await db
      .select()
      .from(teleConsultRequests)
      .where(
        and(
          or(
            eq(teleConsultRequests.status, "Approved"),
            eq(teleConsultRequests.status, "Requested")
          ),
          sql`${teleConsultRequests.preferredDate}::text LIKE ${tomorrowStr + '%'}`
        )
      );

    // Pending payments
    const pendingPaymentsData = await db
      .select()
      .from(payments)
      .where(eq(payments.paymentStatus, "Pending"));

    // Analytics: Top diagnosis tags
    const allVisits = await db.select().from(visits);
    const diagnosisCounts = new Map<string, number>();
    allVisits.forEach((visit) => {
      if (visit.diagnosisTags && Array.isArray(visit.diagnosisTags)) {
        visit.diagnosisTags.forEach((tag) => {
          diagnosisCounts.set(tag, (diagnosisCounts.get(tag) || 0) + 1);
        });
      }
    });
    const topDiagnosis = Array.from(diagnosisCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));

    // Analytics: Patient demographics
    const allPatients = await db.select().from(patients);
    const maleCount = allPatients.filter((p) => p.gender === "Male").length;
    const femaleCount = allPatients.filter((p) => p.gender === "Female").length;
    const avgAge = allPatients
      .filter((p) => p.dateOfBirth)
      .reduce((sum, p) => {
        const age = Math.floor((new Date().getTime() - new Date(p.dateOfBirth!).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
        return sum + age;
      }, 0) / allPatients.filter((p) => p.dateOfBirth).length;

    // Analytics: Most prescribed medications
    const medicationCounts = new Map<string, number>();
    allVisits.forEach((visit) => {
      if (visit.medications && Array.isArray(visit.medications)) {
        visit.medications.forEach((med: any) => {
          medicationCounts.set(med.drugName, (medicationCounts.get(med.drugName) || 0) + 1);
        });
      }
    });
    const topMedications = Array.from(medicationCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    return {
      todayVisits: enrichedTodayVisits,
      tomorrowRevisits,
      tomorrowTeleConsults: tomorrowTeleConsultsData.length,
      stats: {
        totalVisitsToday: enrichedTodayVisits.length,
        pendingPayments: pendingPaymentsData.length,
        teleConsultsToday: todayTeleConsults.length,
        totalPatients: allPatients.length,
        malePatients: maleCount,
        femalePatients: femaleCount,
        avgPatientAge: Math.round(avgAge),
      },
      analytics: {
        topDiagnosis,
        topMedications,
      },
    };
  }

  // Diagnosis tags
  async getAnalytics(startDate: Date, endDate: Date): Promise<any> {
    const allVisits = await db
      .select()
      .from(visits)
      .where(and(gte(visits.visitDate, startDate), lte(visits.visitDate, endDate)));

    const visitsWithPatients = await Promise.all(
      allVisits.map(async (visit) => {
        const [patient] = await db.select().from(patients).where(eq(patients.id, visit.patientId));
        const [payment] = await db.select().from(payments).where(eq(payments.visitId, visit.id));
        return { visit, patient, payment };
      })
    );

    const earnings: { [key: string]: { amount: number; count: number } } = {};
    const newPatientsByDate: { [key: string]: Set<string> } = {};
    const ailments: { [key: string]: number } = {};
    const medications: { [key: string]: { count: number; frequencies: { [key: string]: number }; dosages: { [key: string]: number } } } = {};
    const visitTypes: { [key: string]: number } = {};
    let totalEarnings = 0;
    let newPatients = 0;

    visitsWithPatients.forEach(({ visit, patient, payment }) => {
      const date = new Date(visit.visitDate).toLocaleDateString();
      if (!earnings[date]) earnings[date] = { amount: 0, count: 0 };
      if (!newPatientsByDate[date]) newPatientsByDate[date] = new Set();
      earnings[date].count++;

      if (payment?.paymentStatus === "Paid" && payment?.amount) {
        const amount = parseFloat(payment.amount);
        if (!isNaN(amount)) {
          totalEarnings += amount;
          earnings[date].amount += amount;
        }
      }

      visitTypes[visit.visitType] = (visitTypes[visit.visitType] || 0) + 1;

      if (visit.diagnosisTags) {
        visit.diagnosisTags.forEach((tag: string) => {
          ailments[tag] = (ailments[tag] || 0) + 1;
        });
      }

      if (visit.medications) {
        visit.medications.forEach((med: any) => {
          const medName = med.drugName || med.name;
          if (!medications[medName]) {
            medications[medName] = { count: 0, frequencies: {}, dosages: {} };
          }
          medications[medName].count++;
          
          if (med.frequency) {
            medications[medName].frequencies[med.frequency] = (medications[medName].frequencies[med.frequency] || 0) + 1;
          }
          if (med.dose) {
            medications[medName].dosages[med.dose] = (medications[medName].dosages[med.dose] || 0) + 1;
          }
        });
      }

      if (patient && patient.createdAt >= startDate && patient.createdAt <= endDate) {
        newPatientsByDate[date].add(patient.id);
      }
    });

    const allPatients = await db.select().from(patients);
    newPatients = allPatients.filter((p) => p.createdAt >= startDate && p.createdAt <= endDate).length;

    return {
      earnings: Object.entries(earnings).map(([date, data]) => ({
        date,
        amount: data.amount,
        count: data.count,
      })),
      patients: Object.entries(earnings).map(([date, data]) => ({
        date,
        totalVisits: data.count,
        newPatients: newPatientsByDate[date]?.size || 0,
      })),
      ailments: Object.entries(ailments).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      medications: Object.entries(medications)
        .map(([name, data]) => ({
          name,
          count: data.count,
          commonFrequencies: Object.entries(data.frequencies).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([freq]) => freq),
          commonDosages: Object.entries(data.dosages).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([dose]) => dose),
        }))
        .sort((a, b) => b.count - a.count),
      visitTypes: Object.entries(visitTypes).map(([type, count]) => ({ type, count })),
      summary: {
        totalEarnings,
        totalVisits: allVisits.length,
        newPatients,
        uniqueAilments: Object.keys(ailments).length,
        averageEarningsPerVisit: allVisits.length > 0 ? Math.round(totalEarnings / allVisits.length) : 0,
        visitCompletionRate: allVisits.filter((v) => v.status === "Completed").length / Math.max(allVisits.length, 1),
      },
    };
  }

  // Medication Library operations
  async getMedicationLibrary(): Promise<any[]> {
    return db.select().from(medicationLibrary).orderBy(medicationLibrary.drugName);
  }

  async createMedicationLibraryItem(medication: any): Promise<any> {
    const [item] = await db.insert(medicationLibrary).values(medication).returning();
    return item;
  }

  async updateMedicationLibraryItem(id: string, medication: any): Promise<any> {
    const [item] = await db.update(medicationLibrary).set({ ...medication, updatedAt: new Date() }).where(eq(medicationLibrary.id, id)).returning();
    return item;
  }

  async deleteMedicationLibraryItem(id: string): Promise<void> {
    await db.delete(medicationLibrary).where(eq(medicationLibrary.id, id));
  }

  async getDiagnosisTags(): Promise<string[]> {
    const allVisits = await db.select({ diagnosisTags: visits.diagnosisTags }).from(visits);
    const tags = new Set<string>();
    allVisits.forEach((visit) => {
      if (visit.diagnosisTags && Array.isArray(visit.diagnosisTags)) {
        visit.diagnosisTags.forEach((tag) => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }

  // Test Library operations
  async getTestLibrary(): Promise<any[]> {
    return db.select().from(testLibrary).orderBy(testLibrary.testName);
  }

  async createTestLibraryItem(test: any): Promise<any> {
    const [item] = await db.insert(testLibrary).values(test).returning();
    return item;
  }

  async updateTestLibraryItem(id: string, test: any): Promise<any> {
    const [item] = await db.update(testLibrary).set({ ...test, updatedAt: new Date() }).where(eq(testLibrary.id, id)).returning();
    return item;
  }

  async deleteTestLibraryItem(id: string): Promise<void> {
    await db.delete(testLibrary).where(eq(testLibrary.id, id));
  }

  // Settings operations
  async getSetting(key: string): Promise<string | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.key, key));
    return setting?.value;
  }

  async updateSetting(key: string, value: string, description?: string): Promise<void> {
    const existing = await db.select().from(settings).where(eq(settings.key, key));
    if (existing.length > 0) {
      await db.update(settings).set({ value, description, updatedAt: new Date() }).where(eq(settings.key, key));
    } else {
      await db.insert(settings).values({ key, value, description });
    }
  }
}

export const storage = new DatabaseStorage();
