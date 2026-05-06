import mongoose, { Schema, Document } from 'mongoose';
import { User, Role } from '../types';

const UserSchema = new Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: false
  },
  password_hash: {
    type: String,
    required: false
  },
  role: {
    type: String,
    enum: [Role.MEMBER, Role.EXPERT],
    required: true
  },
  nickname: {
    type: String,
    required: false,
    unique: true,
    sparse: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  stripeCustomerId: {
    type: String,
    required: false,
    unique: true,
    sparse: true
  }
});

export const UserModel = mongoose.model<User & Document>('User', UserSchema);
