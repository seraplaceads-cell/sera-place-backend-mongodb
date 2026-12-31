
import mongoose, { Schema, model } from 'mongoose';
import { randomUUID } from 'node:crypto';

export interface IHero {
  id: string;
  offer: unknown;
  banner: unknown;
  createdAt: Date;
  updatedAt: Date;
}

const heroSchema = new Schema<IHero>(
  {
    id: {
      type: String,
      default: () => randomUUID(),
      unique: true,
      required: true,
    },
    offer: {
      type: Schema.Types.Mixed,
      required: true,
    },
    banner: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'heroes',
  },
);

export const Hero =
  mongoose.models.Hero || model<IHero>('Hero', heroSchema);

export default Hero;
