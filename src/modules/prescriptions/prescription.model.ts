import { Schema, model, type InferSchemaType } from "mongoose";

const medicationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    dosage: { type: String, required: true, trim: true, maxlength: 100 },
    frequency: { type: String, required: true, trim: true, maxlength: 100 },
    duration: { type: String, required: true, trim: true, maxlength: 100 },
    instructions: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false },
);

const prescriptionSchema = new Schema(
  {
    appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    patient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    doctor: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
    diagnosis: { type: String, required: true, trim: true, maxlength: 2000 },
    medications: { type: [medicationSchema], required: true, validate: (items: unknown[]) => items.length > 0 },
    notes: { type: String, trim: true, maxlength: 5000 },
  },
  { timestamps: true },
);

export type PrescriptionDocument = InferSchemaType<typeof prescriptionSchema>;
export const Prescription = model("Prescription", prescriptionSchema);
