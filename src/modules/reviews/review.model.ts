import { Schema, model, type InferSchemaType } from "mongoose";

const reviewSchema = new Schema(
  {
    appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    patient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    doctor: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending", required: true },
    comment: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

reviewSchema.index({ doctor: 1, createdAt: -1 });
reviewSchema.index({ status: 1, createdAt: -1 });

export type ReviewStatus = "Pending" | "Approved" | "Rejected";
export type ReviewDocument = InferSchemaType<typeof reviewSchema>;
export const Review = model("Review", reviewSchema);
