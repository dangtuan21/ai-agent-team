import mongoose, { Schema, Document } from 'mongoose';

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
    enum: ['Active', 'Busy', 'Away'],
    required: true,
    default: 'Away'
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
  workStatus: 'Active' | 'Busy' | 'Away';
  pricingModes: {
    freeMode?: { enabled: boolean };
    hourlyRateMode?: { enabled: boolean; value?: number };
  };
  updatedAt: Date;
}
