import mongoose, { Schema, Document } from 'mongoose';
import { Work } from '../types';

const WorkSchema = new Schema<Work & Document>({
  userEmail: {
    type: String,
    required: true,
    unique: true
  },
  workStatus: {
    type: String,
    enum: ['Active', 'Busy', 'Away'],
    required: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

export const WorkModel = mongoose.model<Work & Document>('Work', WorkSchema);
