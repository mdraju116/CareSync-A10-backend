import { Schema, model, type InferSchemaType } from "mongoose";

export const paymentStatuses = ["Pending", "Paid", "Failed", "Cancelled"] as const;

const paymentSchema = new Schema(
  {
    appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    patient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    tranId: { type: String, required: true, unique: true, maxlength: 100 },
    sessionKey: { type: String, required: true, maxlength: 200 },
    clientOrigin: { type: String, maxlength: 500 },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, enum: ["BDT"], default: "BDT", required: true },
    status: { type: String, enum: paymentStatuses, default: "Pending", required: true },
    validationId: { type: String, maxlength: 100 },
    bankTransactionId: { type: String, maxlength: 100 },
    paidAt: { type: Date },
  },
  { timestamps: true },
);

paymentSchema.index({ patient: 1, createdAt: -1 });

export type PaymentDocument = InferSchemaType<typeof paymentSchema>;
export const Payment = model("Payment", paymentSchema);
