import { Schema, model, type InferSchemaType } from "mongoose";

export const appointmentStatuses = ["Pending", "Confirmed", "In-Progress", "Completed", "Cancelled"] as const;
export type AppointmentStatus = (typeof appointmentStatuses)[number];
export const attendanceStatuses = ["NotMarked", "Attended", "NoShow"] as const;

const attachmentSchema = new Schema(
  {
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    contentType: { type: String, required: true, enum: ["application/pdf", "image/jpeg", "image/png"] },
    sizeBytes: { type: Number, required: true, min: 1, max: 25 * 1024 * 1024 },
  },
  { _id: false },
);

const videoConsultationSchema = new Schema(
  {
    roomName: { type: String, trim: true, maxlength: 64 },
    startedAt: { type: Date },
    endedAt: { type: Date },
  },
  { _id: false },
);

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
    rescheduledAt: {
      type: Date,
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
    attendance: {
      type: String,
      enum: attendanceStatuses,
      default: "NotMarked",
      required: true,
    },
    consultationNotes: {
      type: String,
      trim: true,
      maxlength: 10000,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    videoConsultation: { type: videoConsultationSchema },
  },
  { timestamps: true },
);

appointmentSchema.index(
  { slot: 1 },
  { unique: true, partialFilterExpression: { status: "Confirmed" } },
);
appointmentSchema.index({ doctor: 1, date: 1, status: 1, startTime: 1, endTime: 1 });
appointmentSchema.index({ patient: 1, createdAt: -1 });
appointmentSchema.index({ "videoConsultation.roomName": 1 }, { unique: true, sparse: true });

export type AppointmentDocument = InferSchemaType<typeof appointmentSchema>;
export const Appointment = model("Appointment", appointmentSchema);
