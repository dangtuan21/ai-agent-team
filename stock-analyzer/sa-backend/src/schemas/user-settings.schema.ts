import mongoose, { Schema, Document } from 'mongoose';

const UserSettingsSchema = new Schema({
  email: {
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
  tags: {
    type: [String],
    default: []
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

export const UserSettingsModel = mongoose.model('UserSettings', UserSettingsSchema);

export interface UserSettings extends Document {
  email: string;
  nickname?: string | null;
  pricingModes: {
    freeMode?: { enabled: boolean };
    hourlyRateMode?: { enabled: boolean; value?: number };
  };
  tags?: string[];
  updatedAt: Date;
}
