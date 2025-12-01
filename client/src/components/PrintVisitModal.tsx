import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { Loader2, Download } from "lucide-react";
import type { Visit, Patient, Payment, Medication } from "@shared/schema";

interface PrintVisitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visit: Visit & { patient: Patient; payment?: Payment };
}

const AVAILABLE_FIELDS = {
  patient: {
    label: "Patient Information",
    fields: [
      { id: "patientName", label: "Name" },
      { id: "age", label: "Age" },
      { id: "gender", label: "Gender" },
      { id: "phone", label: "Phone" },
    ],
  },
  visit: {
    label: "Visit Details",
    fields: [
      { id: "visitDate", label: "Visit Date & Time" },
      { id: "visitType", label: "Visit Type" },
      { id: "status", label: "Status" },
    ],
  },
  clinical: {
    label: "Clinical Information",
    fields: [
      { id: "chiefComplaint", label: "Chief Complaint" },
      { id: "historyOfPresentIllness", label: "History of Present Illness" },
      { id: "neurologicalExamination", label: "Neurological Examination" },
      { id: "provisionalDiagnosis", label: "Provisional Diagnosis" },
      { id: "finalDiagnosis", label: "Final Diagnosis" },
      { id: "diagnosisTags", label: "Diagnosis Tags" },
    ],
  },
  management: {
    label: "Management",
    fields: [
      { id: "testsAdvised", label: "Tests Advised" },
      { id: "medications", label: "Medications" },
      { id: "consultationNotes", label: "Consultation Notes" },
      { id: "plan", label: "Treatment Plan" },
      { id: "followupInstructions", label: "Follow-up Instructions" },
    ],
  },
  payment: {
    label: "Payment Information",
    fields: [
      { id: "paymentAmount", label: "Amount" },
      { id: "paymentStatus", label: "Payment Status" },
      { id: "paymentMode", label: "Payment Mode" },
    ],
  },
};

export function PrintVisitModal({ open, onOpenChange, visit }: PrintVisitModalProps) {
  const [selectedFields, setSelectedFields] = useState<Set<string>>(
    new Set(Object.values(AVAILABLE_FIELDS).flatMap(section => section.fields.map(f => f.id)))
  );
  const [isPrinting, setIsPrinting] = useState(false);

  const handleFieldToggle = (fieldId: string) => {
    const newSelected = new Set(selectedFields);
    if (newSelected.has(fieldId)) {
      newSelected.delete(fieldId);
    } else {
      newSelected.add(fieldId);
    }
    setSelectedFields(newSelected);
  };

  const toggleSection = (sectionKey: string) => {
    const section = AVAILABLE_FIELDS[sectionKey as keyof typeof AVAILABLE_FIELDS];
    const allSelected = section.fields.every(f => selectedFields.has(f.id));
    
    const newSelected = new Set(selectedFields);
    if (allSelected) {
      section.fields.forEach(f => newSelected.delete(f.id));
    } else {
      section.fields.forEach(f => newSelected.add(f.id));
    }
    setSelectedFields(newSelected);
  };

  const formatDateTimeIST = (date: string | Date) => {
    return new Date(date).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const generatePDF = async () => {
    try {
      setIsPrinting(true);

      // Create PDF document in A4 size
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const headerSpace = 60; // Space for doctor's letterhead
      const footerSpace = 40; // Space for signature
      const contentHeight = pageHeight - margin - headerSpace - footerSpace;

      let yPosition = margin + headerSpace;
      const lineHeight = 7;

      // Set default font
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);

      // Title
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(14);
      pdf.text("Medical Consultation Report", pageWidth / 2, yPosition, { align: "center" });
      yPosition += lineHeight + 3;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text(formatDateTimeIST(new Date()), pageWidth / 2, yPosition, { align: "center" });
      yPosition += lineHeight + 5;

      pdf.setDrawColor(200, 200, 200);
      pdf.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += lineHeight;

      pdf.setTextColor(0, 0, 0);

      // Patient Information
      if (selectedFields.has("patientName") || selectedFields.has("age") || selectedFields.has("gender") || selectedFields.has("phone")) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.text("Patient Information", margin, yPosition);
        yPosition += lineHeight;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        if (selectedFields.has("patientName")) {
          pdf.text(`Name: ${visit.patient.fullName}`, margin + 3, yPosition);
          yPosition += lineHeight;
        }
        if (selectedFields.has("age")) {
          const age = visit.patient.dateOfBirth
            ? Math.floor((new Date().getTime() - new Date(visit.patient.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
            : "-";
          pdf.text(`Age: ${age} years`, margin + 3, yPosition);
          yPosition += lineHeight;
        }
        if (selectedFields.has("gender")) {
          pdf.text(`Gender: ${visit.patient.gender || "-"}`, margin + 3, yPosition);
          yPosition += lineHeight;
        }
        if (selectedFields.has("phone")) {
          pdf.text(`Phone: ${visit.patient.primaryPhone || "-"}`, margin + 3, yPosition);
          yPosition += lineHeight;
        }
        yPosition += 2;
      }

      // Visit Details
      if (selectedFields.has("visitDate") || selectedFields.has("visitType") || selectedFields.has("status")) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.text("Visit Details", margin, yPosition);
        yPosition += lineHeight;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        if (selectedFields.has("visitDate")) {
          pdf.text(`Date & Time: ${formatDateTimeIST(visit.visitDate)}`, margin + 3, yPosition);
          yPosition += lineHeight;
        }
        if (selectedFields.has("visitType")) {
          pdf.text(`Type: ${visit.visitType}`, margin + 3, yPosition);
          yPosition += lineHeight;
        }
        if (selectedFields.has("status")) {
          pdf.text(`Status: ${visit.status}`, margin + 3, yPosition);
          yPosition += lineHeight;
        }
        yPosition += 2;
      }

      // Clinical Information
      if (
        selectedFields.has("chiefComplaint") ||
        selectedFields.has("historyOfPresentIllness") ||
        selectedFields.has("neurologicalExamination") ||
        selectedFields.has("provisionalDiagnosis") ||
        selectedFields.has("finalDiagnosis") ||
        selectedFields.has("diagnosisTags")
      ) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.text("Clinical Information", margin, yPosition);
        yPosition += lineHeight;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        if (selectedFields.has("chiefComplaint") && visit.chiefComplaint) {
          pdf.text("Chief Complaint:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.chiefComplaint, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }

        if (selectedFields.has("historyOfPresentIllness") && visit.historyOfPresentIllness) {
          pdf.text("History of Present Illness:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.historyOfPresentIllness, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }

        if (selectedFields.has("neurologicalExamination") && visit.neurologicalExamination) {
          pdf.text("Neurological Examination:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.neurologicalExamination, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }

        if (selectedFields.has("provisionalDiagnosis") && visit.provisionalDiagnosis) {
          pdf.text("Provisional Diagnosis:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.provisionalDiagnosis, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }

        if (selectedFields.has("finalDiagnosis") && visit.finalDiagnosis) {
          pdf.text("Final Diagnosis:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.finalDiagnosis, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }

        if (selectedFields.has("diagnosisTags") && visit.diagnosisTags?.length) {
          pdf.text(`Diagnosis Tags: ${visit.diagnosisTags.join(", ")}`, margin + 3, yPosition);
          yPosition += lineHeight + 2;
        }
      }

      // Management
      if (
        selectedFields.has("medications") ||
        selectedFields.has("consultationNotes") ||
        selectedFields.has("plan") ||
        selectedFields.has("followupInstructions")
      ) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.text("Treatment & Management", margin, yPosition);
        yPosition += lineHeight;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        if (selectedFields.has("medications") && visit.medications?.length) {
          pdf.text("Medications:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          visit.medications.forEach((med: Medication, idx: number) => {
            const medText = `${idx + 1}. ${med.drugName}${med.strength ? ` - ${med.strength}` : ""}${med.frequency ? ` - ${med.frequency}` : ""}`;
            pdf.text(medText, margin + 6, yPosition);
            yPosition += lineHeight * 0.7;
          });
          yPosition += 2;
        }

        if (selectedFields.has("consultationNotes") && visit.consultationNotes) {
          pdf.text("Consultation Notes:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.consultationNotes, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }

        if (selectedFields.has("plan") && visit.plan) {
          pdf.text("Treatment Plan:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.plan, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }

        if (selectedFields.has("followupInstructions") && visit.followupInstructions) {
          pdf.text("Follow-up Instructions:", margin + 3, yPosition);
          yPosition += lineHeight * 0.7;
          const splitText = pdf.splitTextToSize(visit.followupInstructions, pageWidth - 2 * margin - 6);
          pdf.text(splitText, margin + 6, yPosition);
          yPosition += splitText.length * lineHeight * 0.7 + 2;
        }
      }

      // Payment Information
      if (selectedFields.has("paymentAmount") || selectedFields.has("paymentStatus") || selectedFields.has("paymentMode")) {
        if (visit.payment) {
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(11);
          pdf.text("Payment Information", margin, yPosition);
          yPosition += lineHeight;

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(10);
          if (selectedFields.has("paymentAmount")) {
            pdf.text(`Amount: ₹${visit.payment.amount}`, margin + 3, yPosition);
            yPosition += lineHeight;
          }
          if (selectedFields.has("paymentStatus")) {
            pdf.text(`Status: ${visit.payment.paymentStatus}`, margin + 3, yPosition);
            yPosition += lineHeight;
          }
          if (selectedFields.has("paymentMode")) {
            pdf.text(`Mode: ${visit.payment.paymentMode || "-"}`, margin + 3, yPosition);
            yPosition += lineHeight;
          }
        }
      }

      // Add footer with space for signature
      const footerY = pageHeight - footerSpace + 20;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(150, 150, 150);
      pdf.text("Doctor's Signature: _________________________", pageWidth / 2, footerY, { align: "center" });

      // Download PDF
      const filename = `visit_report_${visit.patient.fullName.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.pdf`;
      pdf.save(filename);

      onOpenChange(false);
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Print Visit Report</DialogTitle>
          <DialogDescription>
            Select the fields you want to include in the PDF report
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-4">
          <div className="space-y-4">
            {Object.entries(AVAILABLE_FIELDS).map(([sectionKey, section]) => {
              const sectionFields = section.fields;
              const allSelected = sectionFields.every(f => selectedFields.has(f.id));
              const someSelected = sectionFields.some(f => selectedFields.has(f.id));

              return (
                <div key={sectionKey} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`section-${sectionKey}`}
                      checked={allSelected}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate = someSelected && !allSelected;
                        }
                      }}
                      onCheckedChange={() => toggleSection(sectionKey)}
                      data-testid={`checkbox-section-${sectionKey}`}
                    />
                    <Label
                      htmlFor={`section-${sectionKey}`}
                      className="font-semibold cursor-pointer"
                    >
                      {section.label}
                    </Label>
                  </div>
                  <div className="ml-6 space-y-2">
                    {sectionFields.map((field) => (
                      <div key={field.id} className="flex items-center gap-2">
                        <Checkbox
                          id={field.id}
                          checked={selectedFields.has(field.id)}
                          onCheckedChange={() => handleFieldToggle(field.id)}
                          data-testid={`checkbox-field-${field.id}`}
                        />
                        <Label htmlFor={field.id} className="cursor-pointer">
                          {field.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t mt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-cancel-print"
          >
            Cancel
          </Button>
          <Button
            onClick={generatePDF}
            disabled={isPrinting || selectedFields.size === 0}
            className="flex-1"
            data-testid="button-generate-pdf"
          >
            {isPrinting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
