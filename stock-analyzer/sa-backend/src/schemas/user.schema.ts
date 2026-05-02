import mongoose, { Schema, Document } from 'mongoose';
import { User, Role } from '../types';

const UserSchema = new Schema<User & Document>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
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
  }
});

export const UserModel = mongoose.model<User & Document>('User', UserSchema);
