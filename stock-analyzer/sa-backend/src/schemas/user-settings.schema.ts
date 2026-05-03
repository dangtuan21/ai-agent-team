import mongoose, { Schema, Document } from 'mongoose';
import { WorkStatus } from '../types';

const UserSettingsSchema = new Schema({
  userEmail: {
    type: String,
    required: true,
    unique: true
  },
  nickname: {
    type: String,
    required: false
  },
  workStatus: {
    type: String,
    enum: Object.values(WorkStatus),
    required: true,
    default: WorkStatus.Away
  },
  pricingModes: {
    type: Object,
    required: true,
    default: {}
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

export const UserSettingsModel = mongoose.model('UserSettings', UserSettingsSchema);

export interface UserSettings extends Document {
  userEmail: string;
  nickname?: string | null;
  workStatus: WorkStatus;
  pricingModes: {
    freeMode?: { enabled: boolean };
    hourlyRateMode?: { enabled: boolean; value?: number };
  };
  updatedAt: Date;
}
