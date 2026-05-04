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
  pricingModes: {
    freeMode?: { enabled: boolean };
    hourlyRateMode?: { enabled: boolean; value?: number };
  };
  updatedAt: Date;
}
