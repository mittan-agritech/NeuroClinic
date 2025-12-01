# NeuroClinic - MVP Test Credentials

This document provides test credentials to showcase the NeuroClinic MVP with different user roles and their permissions.

## Test User Accounts

### 1. Doctor Account (Full Admin Access)
**Email:** `doctor@neuroclinic.local`  
**Role:** Doctor  
**Access Level:** Full administrative access

**Doctor Permissions:**
- ✅ View all patients and patient records
- ✅ Create new patient records
- ✅ Update patient medical information
- ✅ Create and manage visits (in-clinic, video, telephonic)
- ✅ Approve, reschedule, and cancel tele-consultation requests
- ✅ Update payment status and mark payments as received
- ✅ View dashboard with analytics and statistics
- ✅ Access settings and update profile information
- ✅ View and analyze top diagnoses and medications

**Demo Scenarios for Doctor:**
1. **Patient Management:** Create new patients, view comprehensive patient records with medical history
2. **Visit Management:** Schedule visits, update visit status, add clinical notes
3. **Tele-Consultation:** Approve pending tele-consultations, reschedule appointments, confirm meeting details
4. **Payment Management:** Mark payments as received, update payment status and transaction details
5. **Dashboard Analytics:** View clinic statistics, upcoming appointments, and patient demographics

---

### 2. Receptionist/Staff Account (Operational Access)
**Email:** `receptionist@neuroclinic.local`  
**Role:** Receptionist/Staff  
**Access Level:** Operational functions (limited admin access)

**Receptionist Permissions:**
- ✅ View all patients and patient records
- ✅ Create and update visit records
- ✅ Create new tele-consultation requests
- ✅ View pending tele-consultations
- ✅ View payments and payment history
- ✅ View dashboard
- ✅ Access settings and update own profile
- ❌ Cannot create new patient records (Doctor only)
- ❌ Cannot update patient medical information (Doctor only)
- ❌ Cannot approve/reschedule tele-consultations (Doctor only)
- ❌ Cannot update payment status (Doctor only)

**Demo Scenarios for Receptionist:**
1. **Patient Lookup:** Search and view existing patient records
2. **Appointment Scheduling:** Create visit records for existing patients
3. **Tele-Consultation Requests:** Submit new tele-consultation requests from patients
4. **Dashboard View:** Monitor upcoming appointments and patient flow
5. **Profile Management:** Update personal profile information

---

## How to Test Each Role

### Testing Doctor Account:
1. Log in with the doctor account
2. Try creating a new patient - should succeed
3. Try updating a patient's medical information - should succeed
4. Try approving a tele-consultation request - should succeed
5. Try updating a payment status - should succeed

### Testing Receptionist Account:
1. Log in with the receptionist account
2. Try creating a new patient - should show "Forbidden: Doctor access required" error
3. Try viewing existing patients - should succeed
4. Try creating a visit for an existing patient - should succeed
5. Try approving a tele-consultation - should show "Forbidden: Doctor access required" error
6. Try updating a payment status - should show "Forbidden: Doctor access required" error

---

## MVP Features Demonstrated

### Patient Management
- Comprehensive patient records with demographics
- Medical history (chronic conditions, allergies, past surgeries)
- Contact information and government ID storage
- Physical measurements (height, weight, BMI)

### Visit Management
- Multiple visit types: In-clinic, Video, Telephonic
- Visit status tracking (Scheduled, Waiting, In Consultation, Completed, etc.)
- Clinical notes (chief complaint, examination, diagnosis)
- Test results and attachments
- Medication prescriptions with dosage details
- Automatic free re-consultation within 48 hours

### Tele-Consultation Scheduling
- Request management with approval workflow
- 15-minute duration consultations (7-9 PM IST)
- Multiple consultation modes (Video, Phone, WhatsApp, Zoom, Google Meet)
- Calendar integration (Google Calendar, iOS/Android)
- Meeting link management
- 30-minute pre-consultation reminders

### Payment Management
- Payment tracking with status (Pending, Paid, Partially Paid, Refunded)
- Multiple payment modes (UPI, Cash, Card)
- Default consultation fee: ₹2000
- Free consultations for follow-ups within 48 hours
- Transaction reference tracking
- UPI app selection (GPay, PhonePe, Paytm)

### Dashboard & Analytics
- Today's visits overview
- Tele-consultations pending approval
- Payment collection metrics
- Patient demographics
- Top diagnosis trends
- Most prescribed medications
- Next day's follow-up reminders

### Time Zone Handling
- All times displayed in IST (Indian Standard Time)
- In-clinic visits: 5-7 PM IST
- Tele-consultations: 7-9 PM IST

---

## Role-Based Access Control

The NeuroClinic MVP implements strict backend role-based access control:

### Doctor-Only Operations (403 Forbidden for staff):
- Create patient records
- Update patient information
- Approve/reschedule tele-consultations
- Update payment status

### Shared Operations:
- View all data (patients, visits, payments, tele-consults)
- Create visits and tele-consultation requests
- Update own profile

---

## Notes for Demo

1. **Authentication:** Replit Auth is used for secure authentication via OpenID Connect
2. **Database:** All data is stored in PostgreSQL with proper relationships
3. **API Security:** All endpoints require authentication and role-based authorization
4. **Frontend Validation:** UI reflects user permissions based on role
5. **Backend Enforcement:** Server validates all operations against user role before allowing changes
