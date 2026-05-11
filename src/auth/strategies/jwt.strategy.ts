import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Model } from 'mongoose';
import { UserRole } from '../enums/user-role.enum';
import { User, UserDocument } from '../schemas/user.schema';

interface JwtPayload {
  sub?: string;
  userId?: string;
  id?: string;
  email?: string;
  role?: UserRole;
  tokenVersion?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') ?? 'dev_jwt_secret_change_me',
    });
  }

  async validate(payload: JwtPayload): Promise<{
    userId: string;
    email: string;
    role: UserRole;
    tokenVersion: number;
  }> {
    const userId = payload.sub ?? payload.userId ?? payload.id;

    if (!userId || !payload.email || !payload.role) {
      throw new UnauthorizedException('Invalid JWT payload');
    }

    const user = await this.userModel.findById(userId).select('tokenVersion').lean().exec();

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    const tokenVersion = payload.tokenVersion ?? 0;
    if (tokenVersion !== (user.tokenVersion ?? 0)) {
      throw new UnauthorizedException('Token has been expired');
    }

    return {
      userId,
      email: payload.email,
      role: payload.role,
      tokenVersion,
    };
  }
}
