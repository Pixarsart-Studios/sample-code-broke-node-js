import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { hash } from 'bcryptjs';
import { Model } from 'mongoose';
import { AppModule } from '../app.module';
import { UserRole } from '../auth/enums/user-role.enum';
import { User, UserDocument } from '../auth/schemas/user.schema';

async function seedSuperUser() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const userModel = app.get<Model<UserDocument>>(getModelToken(User.name));

    const email = (process.env.SUPER_USER_EMAIL ?? 'superadmin@example.com').toLowerCase();
    const passwordPlain = process.env.SUPER_USER_PASSWORD ?? 'ChangeMeNow123!';
    const fullName = process.env.SUPER_USER_FULL_NAME ?? 'Default Super User';

    const existing = await userModel.findOne({ email }).lean().exec();

    if (existing) {
      console.log(`Super user already exists for email: ${email}`);
      return;
    }

    const password = await hash(passwordPlain, 12);

    await userModel.create({
      fullName,
      email,
      password,
      role: UserRole.SUPER_USER,
    });

    console.log(`Super user created successfully for email: ${email}`);
  } catch (error) {
    const err = error as { message?: string };
    console.error(`Failed to seed super user: ${err.message ?? 'Unknown error'}`);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

void seedSuperUser();
