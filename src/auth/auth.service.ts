import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { compare, hash } from 'bcryptjs';
import { randomBytes } from 'crypto';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { User, UserDocument } from './schemas/user.schema';
import { UserRole } from './enums/user-role.enum';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';

type VerifiedGooglePayload = TokenPayload & {
  email: string;
  sub: string;
};

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async signup(dto: SignupDto) {
    if (dto.googleIdToken) {
      return this.signupWithGoogle(dto.googleIdToken, dto.role);
    }

    if (!dto.email || !dto.password || !dto.fullName) {
      throw new BadRequestException('fullName, email, and password are required');
    }

    const email = dto.email.toLowerCase();
    const existing = await this.userModel.findOne({ email }).lean().exec();

    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const password = await hash(dto.password, 12);
    const signupRole = this.resolveSignupRole(dto.role);

    const user = await this.userModel.create({
      fullName: dto.fullName,
      email,
      password,
      isEmailVerified: false,
      role: signupRole,
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    if (dto.googleIdToken) {
      return this.loginWithGoogle(dto.googleIdToken);
    }

    if (!dto.email || !dto.password) {
      throw new BadRequestException('email and password are required');
    }

    const email = dto.email.toLowerCase();
    const user = await this.userModel.findOne({ email }).select('+password').exec();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  private async signupWithGoogle(googleIdToken: string, role?: UserRole) {
    const payload = await this.verifyGoogleIdToken(googleIdToken);
    const email = payload.email.toLowerCase();

    const existingUser = await this.userModel.findOne({ email }).exec();
    if (existingUser) {
      if (!existingUser.googleId && payload.sub) {
        existingUser.googleId = payload.sub;
        existingUser.isEmailVerified = true;
      }

      await existingUser.save();

      return this.buildAuthResponse(existingUser);
    }

    const fallbackPassword = randomBytes(32).toString('hex');
    const password = await hash(fallbackPassword, 12);
    const signupRole = this.resolveSignupRole(role);

    const user = await this.userModel.create({
      fullName: payload.name ?? email.split('@')[0],
      email,
      password,
      googleId: payload.sub,
      isEmailVerified: true,
      role: signupRole,
    });

    return this.buildAuthResponse(user);
  }

  private async loginWithGoogle(googleIdToken: string) {
    const payload = await this.verifyGoogleIdToken(googleIdToken);
    const email = payload.email.toLowerCase();

    const user = await this.userModel.findOne({ email }).exec();
    if (!user) {
      throw new UnauthorizedException('Account not found. Please sign up first.');
    }

    if (!user.googleId && payload.sub) {
      user.googleId = payload.sub;
      user.isEmailVerified = true;
      await user.save();
    }

    return this.buildAuthResponse(user);
  }


  async me(userId: string) {
    const user = await this.userModel.findById(userId).lean().exec();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      user: {
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
        role: user.role,
      },
    };
  }

  async logout(userId: string) {
    const updated = await this.userModel
      .findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } }, { new: true })
      .lean()
      .exec();

    if (!updated) {
      throw new UnauthorizedException('User not found');
    }

    return {
      message: 'Logged out successfully',
    };
  }

  private async buildAuthResponse(user: UserDocument) {
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
        role: user.role,
      },
    };
  }

  private resolveSignupRole(role?: UserRole) {
    if (!role || role === UserRole.SUPER_USER) {
      return UserRole.BASIC;
    }

    return role;
  }


  private async verifyGoogleIdToken(googleIdToken: string): Promise<VerifiedGooglePayload> {
    const audience = this.configService.get<string>('GOOGLE_CLIENT_ID');
    if (!audience) {
      throw new BadRequestException('GOOGLE_CLIENT_ID is not configured');
    }

    const ticket = await this.googleClient.verifyIdToken({
      idToken: googleIdToken,
      audience,
    });
    const payload = ticket.getPayload();

    if (!payload?.email || !payload?.email_verified || !payload?.sub) {
      throw new UnauthorizedException('Invalid Google token payload');
    }

    return payload as VerifiedGooglePayload;
  }
}
