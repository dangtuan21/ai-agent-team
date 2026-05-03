import mongoose, { Schema, Document } from 'mongoose';
import { Work, WorkStatus } from '../types';

const WorkSchema = new Schema<Work & Document>({
  userEmail: {
    type: String,
    required: true,
    unique: true
  },
  workStatus: {
    type: String,
    enum: Object.values(WorkStatus),
    required: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

export const WorkModel = mongoose.model<Work & Document>('Work', WorkSchema);
