import { Schema, model, type InferSchemaType } from "mongoose";

export const doctorStatuses = ["Pending", "Approved", "Rejected", "Suspended"] as const;

const doctorSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    specialty: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    qualifications: {
      type: [String],
      required: true,
      validate: {
        validator: (items: string[]) => items.length > 0 && items.every((item) => item.trim().length > 0),
        message: "At least one non-empty qualification is required.",
      },
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 100,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    location: {
      city: { type: String, required: true, trim: true, maxlength: 100 },
      address: { type: String, required: true, trim: true, maxlength: 300 },
    },
    clinic: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
    },
    clinicName: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    status: {
      type: String,
      enum: doctorStatuses,
      default: "Pending",
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  { timestamps: true },
);

doctorSchema.index({ specialty: 1, "location.city": 1 });

export type DoctorDocument = InferSchemaType<typeof doctorSchema>;
export const Doctor = model("Doctor", doctorSchema);
