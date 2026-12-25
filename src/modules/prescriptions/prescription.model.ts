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
    appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true },
    patient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    doctor: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
    diagnosis: { type: String, required: true, trim: true, maxlength: 2000 },
    medications: { type: [medicationSchema], required: true, validate: (items: unknown[]) => items.length > 0 },
    notes: { type: String, trim: true, maxlength: 5000 },
  },
  { timestamps: true },
);

export type PrescriptionDocument = InferSchemaType<typeof prescriptionSchema>;
prescriptionSchema.index({ appointment: 1, createdAt: 1 });

export const Prescription = model("Prescription", prescriptionSchema);

export async function ensurePrescriptionIndexes(): Promise<void> {
  const indexes = await Prescription.collection.indexes().catch((error: unknown) => {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 26) return [];
    throw error;
  });
  const legacyUniqueIndex = indexes.find((index) => {
    const keys = Object.entries(index.key);
    return index.unique === true && keys.length === 1 && keys[0][0] === "appointment" && keys[0][1] === 1;
  });
  if (legacyUniqueIndex?.name) await Prescription.collection.dropIndex(legacyUniqueIndex.name);
}
