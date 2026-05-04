import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage {
  senderId: mongoose.Types.ObjectId;
  text: string;
  timestamp: Date;
}

export interface IConversation extends Document {
  userId: mongoose.Types.ObjectId;
  expertId: mongoose.Types.ObjectId;
  status: 'waiting' | 'active' | 'closed';
  messages: IMessage[];
  pricingMode?: Record<string, any>;
  review?: Record<string, any>;
  payment?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>({
  senderId: { type: Schema.Types.ObjectId, required: true },
  text: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const ConversationSchema = new Schema<IConversation>({
  userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  expertId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  status: { 
    type: String, 
    enum: ['waiting', 'active', 'closed'], 
    default: 'waiting' 
  },
  messages: [MessageSchema],
  pricingMode: { type: Schema.Types.Mixed },
  review: { type: Schema.Types.Mixed },
  payment: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

ConversationSchema.index({ userId: 1, expertId: 1 });
ConversationSchema.index({ status: 1, expertId: 1 });

export const ConversationModel = mongoose.model<IConversation>('Conversation', ConversationSchema);
