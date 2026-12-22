import { Schema, model, type InferSchemaType } from "mongoose";

const supportTicketSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 150 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    status: { type: String, enum: ["Open", "In-Progress", "Resolved"], default: "Open", required: true },
  },
  { timestamps: true },
);

supportTicketSchema.index({ status: 1, createdAt: -1 });

export type SupportTicketDocument = InferSchemaType<typeof supportTicketSchema>;
export const SupportTicket = model("SupportTicket", supportTicketSchema);
