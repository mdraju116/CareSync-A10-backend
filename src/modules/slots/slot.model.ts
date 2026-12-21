import { Schema, model, type InferSchemaType } from "mongoose";

export const consultationModes = ["In-Person", "Online"] as const;

const slotSchema = new Schema(
  {
    doctor: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    startTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    },
    endTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    mode: {
      type: String,
      enum: consultationModes,
      required: true,
    },
    isBooked: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  { timestamps: true },
);

slotSchema.index({ doctor: 1, date: 1, startTime: 1, endTime: 1 });

export type SlotDocument = InferSchemaType<typeof slotSchema>;
export const Slot = model("Slot", slotSchema);
