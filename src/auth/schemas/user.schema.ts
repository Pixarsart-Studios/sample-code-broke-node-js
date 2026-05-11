import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { UserRole } from '../enums/user-role.enum';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, versionKey: false })
export class User {
  @Prop({ required: true, trim: true, maxlength: 120 })
  fullName!: string;

  @Prop({ required: true, trim: true, lowercase: true, unique: true, index: true })
  email!: string;

  @Prop({ required: true, select: false })
  password!: string;

  @Prop({ trim: true, index: true, sparse: true })
  googleId?: string;

  @Prop({ trim: true, index: true, sparse: true, unique: true })
  stripeCustomerId?: string;

  @Prop({ type: Date })
  stripeCustomerSyncedAt?: Date;

  @Prop({ default: false })
  isEmailVerified!: boolean;

  @Prop({ default: 0 })
  tokenVersion!: number;

  @Prop({ enum: UserRole, default: UserRole.BASIC })
  role!: UserRole;
}

export const UserSchema = SchemaFactory.createForClass(User);
