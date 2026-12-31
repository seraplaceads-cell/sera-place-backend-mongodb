
import mongoose, { Schema, model } from 'mongoose';

export interface ILead {
  name: string;
  email: string;
  from: string;
  company: string | null;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILead>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    from: {
      type: String,
      required: true,
      default: 'chatbot',
    },
    company: {
      type: String,
      default: null,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'leads',
  },
);

const Lead =
  mongoose.models.Lead || model<ILead>('Lead', leadSchema);

export default Lead;
