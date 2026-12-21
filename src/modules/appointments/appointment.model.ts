import { Schema, model, type InferSchemaType } from "mongoose";

export const appointmentStatuses = ["Confirmed", "Cancelled"] as const;

const appointmentSchema = new Schema(
  {
    patient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctor: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    slot: {
      type: Schema.Types.ObjectId,
      ref: "Slot",
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: appointmentStatuses,
      default: "Confirmed",
      required: true,
    },
  },
  { timestamps: true },
);

appointmentSchema.index(
  { slot: 1 },
  { unique: true, partialFilterExpression: { status: "Confirmed" } },
);
appointmentSchema.index({ doctor: 1, date: 1, status: 1, startTime: 1, endTime: 1 });
appointmentSchema.index({ patient: 1, createdAt: -1 });

export type AppointmentDocument = InferSchemaType<typeof appointmentSchema>;
export const Appointment = model("Appointment", appointmentSchema);
