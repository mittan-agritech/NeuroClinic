import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isDoctorOnly } from "./replitAuth";
import { insertPatientSchema, insertVisitSchema, insertPaymentSchema, insertTeleConsultRequestSchema, type InsertPayment } from "@shared/schema";
import { differenceInHours } from "date-fns";
import { z } from "zod";
import passport from "passport";
import { hashPassword } from "./auth";

async function initializeTestData() {
  try {
    const existingPatients = await storage.getPatients();
    if (existingPatients.length > 0) {
      return; // Data already seeded
    }

    const doctorUser = await storage.getUserByEmail("doctor@neuroclinic.local");
    if (!doctorUser) return;

    const patientNames = [
      { name: "Rajesh Kumar Sharma", gender: "Male", dob: "1975-03-15", phone: "9876543210", city: "Delhi" },
      { name: "Priya Desai", gender: "Female", dob: "1982-07-22", phone: "9876543211", city: "Mumbai" },
      { name: "Amit Patel", gender: "Male", dob: "1988-11-08", phone: "9876543212", city: "Bangalore" },
      { name: "Meera Gupta", gender: "Female", dob: "1995-06-30", phone: "9876543213", city: "Pune" },
      { name: "Vikram Singh", gender: "Male", dob: "1970-01-12", phone: "9876543214", city: "Chennai" },
    ];

    const colors = ["#ff0000", "#0000ff", "#00ff00", "#ffff00", "#ff00ff"];
    const patientIds: string[] = [];

    for (let i = 0; i < patientNames.length; i++) {
      const p = patientNames[i];
      const patient = await storage.createPatient({
        fullName: p.name,
        gender: p.gender,
        dateOfBirth: p.dob,
        maritalStatus: i % 2 === 0 ? "Married" : "Single",
        primaryPhone: p.phone,
        alternatePhone: `912345678${i}`,
        email: `${p.name.toLowerCase().replace(" ", ".")}@email.com`,
        city: p.city,
        state: i === 0 ? "Delhi" : i === 1 ? "Maharashtra" : i === 2 ? "Karnataka" : i === 3 ? "Maharashtra" : "Tamil Nadu",
        pincode: `${400000 + i}`,
        bloodGroup: ["O+", "B+", "AB+", "A+", "O-"][i],
        govtIdType: "Aadhaar",
        govtIdNumber: `${123456789000 + i}`,
        heightCm: `${160 + i * 2}`,
        weightKg: `${60 + i * 3}`,
        chronicConditions: i % 2 === 0 ? ["Hypertension"] : ["Migraine"],
        allergies: ["Penicillin"],
        pastSurgeries: ["None"],
        familyHistory: "Medical history present",
        profileImageUrl: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='${colors[i]}' width='100' height='100'/%3E%3C/svg%3E`,
      });
      patientIds.push(patient.id);
    }

    const today = new Date("2025-12-01");
    const visitTypes = ["In-clinic", "Video"];

    for (let pIdx = 0; pIdx < patientIds.length; pIdx++) {
      for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
        const visitDate = new Date(today);
        visitDate.setDate(visitDate.getDate() + dayOffset);
        visitDate.setHours(17 + dayOffset, 0, 0, 0);

        const visit = await storage.createVisit({
          patientId: patientIds[pIdx],
          visitType: visitTypes[dayOffset % 2],
          visitDate: visitDate.toISOString(),
          status: dayOffset === 0 ? "Completed" : "Scheduled",
          chiefComplaint: "Regular checkup",
          examination: "Patient stable",
          finalDiagnosis: dayOffset === 0 ? "Mild tension headache" : undefined,
          diagnosisTags: dayOffset === 0 ? ["Headache"] : [],
          medications: dayOffset === 0 ? [{ drugName: "Ibuprofen", strength: "400mg", form: "Tablet", dose: "1", frequency: "TDS", durationDays: 7 }] : [],
          notes: "Follow-up advised",
          isFollowupVisit: dayOffset > 0,
        });

        if (dayOffset === 0) {
          await storage.createPayment({
            visitId: visit.id,
            amount: "2000.00",
            paymentMode: ["UPI", "Cash"][pIdx % 2],
            paymentStatus: "Paid",
            upiApp: pIdx % 2 === 0 ? "Google Pay" : "PhonePe",
          });
        }
      }
    }

    for (let pIdx = 0; pIdx < patientIds.length; pIdx++) {
      const consultDate = new Date(today);
      consultDate.setDate(consultDate.getDate() + (pIdx % 3) + 1);
      consultDate.setHours(19, 0, 0, 0);

      await storage.createTeleConsultRequest({
        patientId: patientIds[pIdx],
        requestedDate: consultDate,
        consultationType: pIdx % 2 === 0 ? "Video" : "Telephonic",
        status: ["Scheduled", "Completed"][pIdx % 2],
        meetingLink: `https://meet.example.com/${Math.random().toString(36).slice(2, 9)}`,
        notes: "Patient requested follow-up",
      });
    }

    console.log("Test data initialized successfully!");
  } catch (error) {
    console.error("Error initializing test data:", error);
  }
}

export async function registerRoutes(server: Server, app: Express): Promise<void> {
  // Auth middleware
  await setupAuth(app);
  
  // Initialize test data if needed
  await initializeTestData();

  // Local auth signup route
  app.post("/api/auth/signup", async (req: any, res) => {
    try {
      const { email, password, role } = req.body;

      if (!email || !password || !role) {
        return res.status(400).json({ message: "Email, password, and role are required" });
      }

      if (!["doctor", "receptionist"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const passwordHash = await hashPassword(password);
      const user = await storage.createLocalUser({
        email,
        passwordHash,
        role,
        firstName: email.split("@")[0],
        authMethod: "local",
      });

      // Log user in
      req.login(
        {
          claims: { sub: user.id },
          role: user.role,
          email: user.email,
        },
        (err: any) => {
          if (err) return res.status(500).json({ message: "Login failed" });
          res.status(201).json({ message: "User created successfully", user });
        }
      );
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // Local auth login route
  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return res.status(500).json({ message: "Login error" });
      if (!user) return res.status(401).json({ message: info?.message || "Invalid credentials" });

      req.login(user, (err) => {
        if (err) return res.status(500).json({ message: "Login failed" });
        res.json({ message: "Logged in successfully", user });
      });
    })(req, res, next);
  });

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Dashboard
  app.get("/api/dashboard", isAuthenticated, async (req, res) => {
    try {
      const data = await storage.getDashboardData();
      res.json(data);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
      res.status(500).json({ message: "Failed to fetch dashboard data" });
    }
  });

  // Diagnosis tags
  app.get("/api/diagnosis-tags", isAuthenticated, async (req, res) => {
    try {
      const tags = await storage.getDiagnosisTags();
      res.json(tags);
    } catch (error) {
      console.error("Error fetching diagnosis tags:", error);
      res.status(500).json({ message: "Failed to fetch diagnosis tags" });
    }
  });

  // Analytics (Doctor only)
  app.get("/api/analytics", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      const startDate = new Date(req.query.startDate as string);
      const endDate = new Date(req.query.endDate as string);
      const analytics = await storage.getAnalytics(startDate, endDate);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Medication Library (Doctor only)
  app.get("/api/medications", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      const medications = await storage.getMedicationLibrary();
      res.json(medications);
    } catch (error) {
      console.error("Error fetching medications:", error);
      res.status(500).json({ message: "Failed to fetch medications" });
    }
  });

  app.post("/api/medications", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      const medication = await storage.createMedicationLibraryItem({ ...req.body, createdByUserId: req.user.id });
      res.json(medication);
    } catch (error) {
      console.error("Error creating medication:", error);
      res.status(500).json({ message: "Failed to create medication" });
    }
  });

  app.patch("/api/medications/:id", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      const medication = await storage.updateMedicationLibraryItem(req.params.id, req.body);
      res.json(medication);
    } catch (error) {
      console.error("Error updating medication:", error);
      res.status(500).json({ message: "Failed to update medication" });
    }
  });

  app.delete("/api/medications/:id", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      await storage.deleteMedicationLibraryItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting medication:", error);
      res.status(500).json({ message: "Failed to delete medication" });
    }
  });

  // Test Library (Doctor only)
  app.get("/api/tests", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      const tests = await storage.getTestLibrary();
      res.json(tests);
    } catch (error) {
      console.error("Error fetching tests:", error);
      res.status(500).json({ message: "Failed to fetch tests" });
    }
  });

  app.post("/api/tests", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      const test = await storage.createTestLibraryItem({ ...req.body, createdByUserId: req.user.id });
      res.json(test);
    } catch (error) {
      console.error("Error creating test:", error);
      res.status(500).json({ message: "Failed to create test" });
    }
  });

  app.patch("/api/tests/:id", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      const test = await storage.updateTestLibraryItem(req.params.id, req.body);
      res.json(test);
    } catch (error) {
      console.error("Error updating test:", error);
      res.status(500).json({ message: "Failed to update test" });
    }
  });

  app.delete("/api/tests/:id", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      await storage.deleteTestLibraryItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting test:", error);
      res.status(500).json({ message: "Failed to delete test" });
    }
  });

  // Patient routes
  app.get("/api/patients", isAuthenticated, async (req, res) => {
    try {
      const patients = await storage.getPatients();
      res.json(patients);
    } catch (error) {
      console.error("Error fetching patients:", error);
      res.status(500).json({ message: "Failed to fetch patients" });
    }
  });

  app.get("/api/patients/:id", isAuthenticated, async (req, res) => {
    try {
      const patient = await storage.getPatient(req.params.id);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      res.json(patient);
    } catch (error) {
      console.error("Error fetching patient:", error);
      res.status(500).json({ message: "Failed to fetch patient" });
    }
  });

  app.post("/api/patients", isAuthenticated, isDoctorOnly, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = insertPatientSchema.safeParse({
        ...req.body,
        createdByUserId: userId,
      });
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid patient data", errors: parsed.error.errors });
      }

      const patient = await storage.createPatient(parsed.data);
      res.status(201).json(patient);
    } catch (error) {
      console.error("Error creating patient:", error);
      res.status(500).json({ message: "Failed to create patient" });
    }
  });

  app.patch("/api/patients/:id", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      const patient = await storage.updatePatient(req.params.id, req.body);
      res.json(patient);
    } catch (error) {
      console.error("Error updating patient:", error);
      res.status(500).json({ message: "Failed to update patient" });
    }
  });

  app.delete("/api/patients/:id", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      await storage.deletePatient(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting patient:", error);
      res.status(500).json({ message: "Failed to delete patient" });
    }
  });

  app.get("/api/patients/search", isAuthenticated, async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.json([]);
      }
      const patients = await storage.searchPatients(query);
      res.json(patients);
    } catch (error) {
      console.error("Error searching patients:", error);
      res.status(500).json({ message: "Failed to search patients" });
    }
  });

  // Visit routes
  app.get("/api/visits", isAuthenticated, async (req, res) => {
    try {
      const visits = await storage.getVisits();
      res.json(visits);
    } catch (error) {
      console.error("Error fetching visits:", error);
      res.status(500).json({ message: "Failed to fetch visits" });
    }
  });

  app.get("/api/visits/:id", isAuthenticated, async (req, res) => {
    try {
      const visit = await storage.getVisit(req.params.id);
      if (!visit) {
        return res.status(404).json({ message: "Visit not found" });
      }
      res.json(visit);
    } catch (error) {
      console.error("Error fetching visit:", error);
      res.status(500).json({ message: "Failed to fetch visit" });
    }
  });

  app.post("/api/visits", isAuthenticated, async (req, res) => {
    try {
      const { paymentMode, upiApp, ...visitData } = req.body;
      
      const parsed = insertVisitSchema.safeParse(visitData);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid visit data", errors: parsed.error.errors });
      }

      // Create the visit
      const visit = await storage.createVisit(parsed.data);

      // Get consultation fee from settings or use default
      const isFollowup = parsed.data.isFollowupVisit === true;
      const defaultFee = await storage.getSetting("consultation_fee") || "2000";

      // Create payment record
      const paymentData = {
        visitId: visit.id,
        patientId: parsed.data.patientId,
        amount: isFollowup ? "0" : defaultFee,
        currency: "INR",
        paymentType: "Consultation" as const,
        paymentMode: isFollowup ? null : paymentMode || null,
        paymentStatus: isFollowup ? "Not required" : "Pending",
        upiApp: paymentMode === "UPI" ? upiApp || null : null,
      };

      await storage.createPayment(paymentData);

      res.status(201).json(visit);
    } catch (error) {
      console.error("Error creating visit:", error);
      res.status(500).json({ message: "Failed to create visit" });
    }
  });

  app.patch("/api/visits/:id", isAuthenticated, async (req, res) => {
    try {
      const visit = await storage.updateVisit(req.params.id, req.body);
      res.json(visit);
    } catch (error) {
      console.error("Error updating visit:", error);
      res.status(500).json({ message: "Failed to update visit" });
    }
  });

  app.delete("/api/visits/:id", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      await storage.deleteVisit(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting visit:", error);
      res.status(500).json({ message: "Failed to delete visit" });
    }
  });

  // Payment routes
  app.get("/api/payments/:id", isAuthenticated, async (req, res) => {
    try {
      const payment = await storage.getPaymentByVisit(req.params.id);
      if (!payment) {
        return res.status(404).json({ message: "Payment not found" });
      }
      res.json(payment);
    } catch (error) {
      console.error("Error fetching payment:", error);
      res.status(500).json({ message: "Failed to fetch payment" });
    }
  });

  app.patch("/api/payments/:id", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      const { paymentStatus, paymentDate, paymentMode, transactionReference, upiApp } = req.body;
      
      // Build update object with only provided fields
      const updateData: Partial<InsertPayment> = {};
      if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus;
      if (paymentDate !== undefined) updateData.paymentDate = paymentDate ? new Date(paymentDate) : undefined;
      if (paymentMode !== undefined) updateData.paymentMode = paymentMode;
      if (transactionReference !== undefined) updateData.transactionReference = transactionReference;
      if (upiApp !== undefined) updateData.upiApp = upiApp;
      
      const payment = await storage.updatePayment(req.params.id, updateData);
      res.json(payment);
    } catch (error) {
      console.error("Error updating payment:", error);
      res.status(500).json({ message: "Failed to update payment" });
    }
  });

  // Tele-consult request routes
  app.get("/api/tele-consult-requests", isAuthenticated, async (req, res) => {
    try {
      const requests = await storage.getTeleConsultRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching tele-consult requests:", error);
      res.status(500).json({ message: "Failed to fetch tele-consult requests" });
    }
  });

  app.post("/api/tele-consult-requests", isAuthenticated, async (req, res) => {
    try {
      const parsed = insertTeleConsultRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request data", errors: parsed.error.errors });
      }

      const request = await storage.createTeleConsultRequest(parsed.data);
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating tele-consult request:", error);
      res.status(500).json({ message: "Failed to create tele-consult request" });
    }
  });

  app.patch("/api/tele-consult-requests/:id", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      const updateSchema = z.object({
        status: z.string().optional(),
        confirmedDatetime: z.string().optional(),
        meetingLink: z.string().optional().nullable(),
        consultChannel: z.string().optional().nullable(),
        notesInternal: z.string().optional().nullable(),
        cancellationReason: z.string().optional().nullable(),
      });

      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request data", errors: parsed.error.errors });
      }

      // Convert confirmedDatetime string to Date if present
      const updateData: any = { ...parsed.data };
      if (updateData.confirmedDatetime && typeof updateData.confirmedDatetime === 'string') {
        updateData.confirmedDatetime = new Date(updateData.confirmedDatetime);
      }

      const request = await storage.updateTeleConsultRequest(req.params.id, updateData);
      res.json(request);
    } catch (error) {
      console.error("Error updating tele-consult request:", error);
      res.status(500).json({ message: "Failed to update tele-consult request" });
    }
  });

  // Seed endpoint for test data
  app.post("/api/seed-test-data", isDoctorOnly, async (req: any, res) => {
    try {
      const doctorId = req.user.claims.sub;
      
      const patientNames = [
        { name: "Rajesh Kumar Sharma", gender: "Male", dob: "1975-03-15", phone: "9876543210", city: "Delhi" },
        { name: "Priya Desai", gender: "Female", dob: "1982-07-22", phone: "9876543211", city: "Mumbai" },
        { name: "Amit Patel", gender: "Male", dob: "1988-11-08", phone: "9876543212", city: "Bangalore" },
        { name: "Meera Gupta", gender: "Female", dob: "1995-06-30", phone: "9876543213", city: "Pune" },
        { name: "Vikram Singh", gender: "Male", dob: "1970-01-12", phone: "9876543214", city: "Chennai" },
      ];

      const colors = ["#ff0000", "#0000ff", "#00ff00", "#ffff00", "#ff00ff"];
      const patientIds: string[] = [];

      for (let i = 0; i < patientNames.length; i++) {
        const p = patientNames[i];
        const patient = await storage.createPatient({
          fullName: p.name,
          gender: p.gender,
          dateOfBirth: p.dob,
          maritalStatus: i % 2 === 0 ? "Married" : "Single",
          primaryPhone: p.phone,
          alternatePhone: `912345678${i}`,
          email: `${p.name.toLowerCase().replace(" ", ".")}@email.com`,
          city: p.city,
          state: i === 0 ? "Delhi" : i === 1 ? "Maharashtra" : i === 2 ? "Karnataka" : i === 3 ? "Maharashtra" : "Tamil Nadu",
          pincode: `${400000 + i}`,
          bloodGroup: ["O+", "B+", "AB+", "A+", "O-"][i],
          govtIdType: "Aadhaar",
          govtIdNumber: `${123456789000 + i}`,
          heightCm: `${160 + i * 2}`,
          weightKg: `${60 + i * 3}`,
          chronicConditions: i % 2 === 0 ? ["Hypertension"] : ["Migraine"],
          allergies: ["Penicillin"],
          pastSurgeries: ["None"],
          familyHistory: "Medical history present",
          profileImageUrl: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='${colors[i]}' width='100' height='100'/%3E%3C/svg%3E`,
        }, doctorId);
        patientIds.push(patient.id);
      }

      // Create visits for today and next 3 days
      const today = new Date("2025-12-01");
      const visitTypes = ["In-clinic", "Video"];

      for (let pIdx = 0; pIdx < patientIds.length; pIdx++) {
        for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
          const visitDate = new Date(today);
          visitDate.setDate(visitDate.getDate() + dayOffset);
          visitDate.setHours(17 + dayOffset, 0, 0, 0);

          const visit = await storage.createVisit({
            patientId: patientIds[pIdx],
            visitType: visitTypes[dayOffset % 2],
            visitDate: visitDate.toISOString(),
            status: dayOffset === 0 ? "Completed" : "Scheduled",
            chiefComplaint: "Regular checkup and consultation",
            historyOfPresentIllness: dayOffset === 0 ? "Patient reports mild headaches for past 2 days" : undefined,
            neurologicalExamination: dayOffset === 0 ? "Cranial nerves intact, motor and sensory intact, reflexes normal" : undefined,
            finalDiagnosis: dayOffset === 0 ? "Mild tension headache" : undefined,
            diagnosisTags: dayOffset === 0 ? ["Headache", "Managed"] : [],
            consultationNotes: dayOffset === 0 ? "Patient advised rest and hydration. Continue current medications." : undefined,
            plan: dayOffset === 0 ? "Follow up in 1 week if symptoms persist. Advised to contact if worsens." : undefined,
            medications: dayOffset === 0 ? [{ drugName: "Ibuprofen", strength: "400mg", form: "Tablet", dose: "1", frequency: "TDS", durationDays: 7 }] : [],
            followupInstructions: dayOffset === 0 ? "Rest for 2-3 days, adequate hydration, pain relief as needed" : undefined,
            isFollowupVisit: dayOffset > 0,
          });

          if (dayOffset === 0) {
            await storage.createPayment({
              visitId: visit.id,
              amount: "2000.00",
              paymentMode: ["UPI", "Cash"][pIdx % 2],
              paymentStatus: "Paid",
              upiApp: pIdx % 2 === 0 ? "Google Pay" : "PhonePe",
            });
          }
        }
      }

      // Create tele-consult requests
      for (let pIdx = 0; pIdx < patientIds.length; pIdx++) {
        const consultDate = new Date(today);
        consultDate.setDate(consultDate.getDate() + (pIdx % 3) + 1);
        consultDate.setHours(19, 0, 0, 0);

        await storage.createTeleConsultRequest({
          patientId: patientIds[pIdx],
          requestedDate: consultDate,
          consultationType: pIdx % 2 === 0 ? "Video" : "Telephonic",
          status: ["Scheduled", "Completed"][pIdx % 2],
          meetingLink: `https://meet.example.com/${Math.random().toString(36).slice(2, 9)}`,
          notes: "Patient requested follow-up",
        });
      }

      res.json({ message: "Test data seeded successfully", patientCount: patientIds.length });
    } catch (error) {
      console.error("Seeding error:", error);
      res.status(500).json({ message: "Seeding failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Settings routes
  app.get("/api/settings/:key", isAuthenticated, async (req, res) => {
    try {
      const value = await storage.getSetting(req.params.key);
      res.json({ key: req.params.key, value: value || null });
    } catch (error) {
      console.error("Error fetching setting:", error);
      res.status(500).json({ message: "Failed to fetch setting" });
    }
  });

  app.patch("/api/settings/:key", isAuthenticated, isDoctorOnly, async (req, res) => {
    try {
      const { value, description } = req.body;
      if (!value) {
        return res.status(400).json({ message: "Value is required" });
      }
      await storage.updateSetting(req.params.key, value, description);
      res.json({ key: req.params.key, value });
    } catch (error) {
      console.error("Error updating setting:", error);
      res.status(500).json({ message: "Failed to update setting" });
    }
  });
}
