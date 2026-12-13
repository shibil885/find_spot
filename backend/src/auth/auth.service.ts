import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { RegisterDto, LoginDto, VerifyOtpDto, ResendOtpDto } from './dto/auth.dto';
import { Role } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    username: string;
    role: Role;
    isEmailVerified: boolean;
  };
}

@Injectable()
export class AuthService {
  private readonly SALT_ROUNDS = 12;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  // ─────────────────────────────────────────────────────────────────
  // REGISTER
  // ─────────────────────────────────────────────────────────────────

  async register(dto: RegisterDto): Promise<AuthResponse> {
    // Check uniqueness
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: dto.email.toLowerCase() },
          { username: dto.username.toLowerCase() },
          ...(dto.phone ? [{ phone: dto.phone }] : []),
        ],
      },
    });

    if (existing) {
      if (existing.email === dto.email.toLowerCase()) {
        throw new ConflictException('An account with this email already exists');
      }
      if (existing.username === dto.username.toLowerCase()) {
        throw new ConflictException('This username is already taken');
      }
      if (dto.phone && existing.phone === dto.phone) {
        throw new ConflictException('This phone number is already registered');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, this.SALT_ROUNDS);
    const otpCode = this.generateOtp();
    const otpExpiresAt = new Date(Date.now() + this.getOtpExpiryMs());

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        username: dto.username.toLowerCase(),
        phone: dto.phone,
        passwordHash,
        role: Role.USER,
        isEmailVerified: false,
        otpCode,
        otpExpiresAt,
      },
    });

    // Send OTP email (don't await — fire and forget)
    this.emailService.sendOtpEmail(user.email, otpCode, user.username).catch(err => {
      console.error('Failed to send OTP email:', err);
    });

    return this.buildAuthResponse(user);
  }

  // ─────────────────────────────────────────────────────────────────
  // LOGIN
  // ─────────────────────────────────────────────────────────────────

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      // Constant-time response to prevent email enumeration
      await bcrypt.compare(dto.password, '$2b$12$invalidhashforsecuritypurpose');
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.isSuspended) {
      throw new UnauthorizedException('Your account has been suspended. Please contact support.');
    }

    if (!user.isEmailVerified) {
      throw new BadRequestException('Please verify your email before logging in. Check your inbox for the OTP code.');
    }

    return this.buildAuthResponse(user);
  }

  // ─────────────────────────────────────────────────────────────────
  // VERIFY OTP
  // ─────────────────────────────────────────────────────────────────

  async verifyOtp(dto: VerifyOtpDto): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or OTP code');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Check test code first (for development)
    const testCode = this.config.get<string>('app.otp.testCode');
    if (testCode && dto.otpCode === testCode) {
      // Test code is valid — verify the user
      return this.verifyUserEmail(user);
    }

    // Validate OTP
    if (!user.otpCode || !user.otpExpiresAt) {
      throw new BadRequestException('No OTP code found. Please request a new one.');
    }

    if (user.otpCode !== dto.otpCode) {
      throw new UnauthorizedException('Invalid OTP code');
    }

    if (new Date() > user.otpExpiresAt) {
      throw new UnauthorizedException('OTP code has expired. Please request a new one.');
    }

    return this.verifyUserEmail(user);
  }

  // ─────────────────────────────────────────────────────────────────
  // RESEND OTP
  // ─────────────────────────────────────────────────────────────────

  async resendOtp(dto: ResendOtpDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      // Don't reveal if email exists — return success anyway
      return { message: 'If the email exists, a new OTP has been sent' };
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    const otpCode = this.generateOtp();
    const otpExpiresAt = new Date(Date.now() + this.getOtpExpiryMs());

    await this.prisma.user.update({
      where: { id: user.id },
      data: { otpCode, otpExpiresAt },
    });

    // Send OTP email (don't await)
    this.emailService.sendOtpEmail(user.email, otpCode, user.username).catch(err => {
      console.error('Failed to send OTP email:', err);
    });

    return { message: 'If the email exists, a new OTP has been sent' };
  }

  // ─────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────

  private async verifyUserEmail(user: any): Promise<AuthResponse> {
    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        otpCode: null,
        otpExpiresAt: null,
      },
    });

    return this.buildAuthResponse(updatedUser);
  }

  private generateOtp(): string {
    const length = this.config.get<number>('app.otp.codeLength') ?? 6;
    return Math.floor(10 ** (length - 1) + Math.random() * 9 * 10 ** (length - 1)).toString();
  }

  private getOtpExpiryMs(): number {
    const minutes = this.config.get<number>('app.otp.expiresInMinutes') ?? 10;
    return minutes * 60 * 1000;
  }

  private buildAuthResponse(user: {
    id: string;
    email: string;
    username: string;
    role: Role;
    isEmailVerified: boolean;
  }): AuthResponse {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    };
  }

  async validateJwtPayload(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, username: true, role: true, isSuspended: true },
    });

    if (!user || user.isSuspended) return null;
    return user;
  }
}