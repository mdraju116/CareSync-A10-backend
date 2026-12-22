import { Schema, model, type InferSchemaType } from "mongoose";

export const userRoles = ["Admin", "Operator", "User"] as const;
export type UserRole = (typeof userRoles)[number];

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      select: false,
      minlength: 1,
    },
    role: {
      type: String,
      enum: userRoles,
      default: "User",
      required: true,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    avatarUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { timestamps: true },
);

export type UserDocument = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
