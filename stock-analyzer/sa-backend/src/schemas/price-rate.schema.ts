import mongoose, { Schema, Document } from 'mongoose';
import { PriceRate, PricingMode } from '../types';

const PricingModeSchema = new Schema<PricingMode>({
  mode: {
    type: String,
    enum: ['free', 'hourly', 'project'],
    required: true
  },
  hourlyRate: {
    type: Number,
    required: false
  }
});

const PriceRateSchema = new Schema<PriceRate & Document>({
  userEmail: {
    type: String,
    required: true,
    unique: true
  },
  pricingModes: {
    type: [PricingModeSchema],
    required: true
  }
});

export const PriceRateModel = mongoose.model<PriceRate & Document>('PriceRate', PriceRateSchema);
