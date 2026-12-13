/**
 * FindSpot — Email Service
 * Handles sending emails via nodemailer (SMTP)
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    const emailConfig = config.get('app.email');

    if (emailConfig?.host && emailConfig?.user && emailConfig?.pass) {
      this.transporter = nodemailer.createTransport({
        host: emailConfig.host,
        port: emailConfig.port,
        secure: emailConfig.secure,
        auth: {
          user: emailConfig.user,
          pass: emailConfig.pass,
        },
      });

      // Verify connection on startup
      this.transporter.verify()
        .then(() => this.logger.log('SMTP connection verified'))
        .catch(err => this.logger.warn('SMTP verification failed:', err.message));
    } else {
      this.logger.warn('Email configuration incomplete — emails will be logged only');
      // Create a mock transporter for development
      this.transporter = {
        sendMail: async (options: any) => {
          this.logger.log(`[MOCK EMAIL] To: ${options.to}, Subject: ${options.subject}`);
          this.logger.log(`[MOCK EMAIL] Body: ${options.html || options.text}`);
          return { messageId: 'mock-' + Date.now() };
        },
      } as any;
    }
  }

  /**
   * Send OTP verification email
   */
  async sendOtpEmail(email: string, otpCode: string, username: string): Promise<void> {
    const emailConfig = this.config.get('app.email');
    const otpConfig = this.config.get('app.otp');
    const expiresIn = otpConfig?.expiresInMinutes ?? 10;

    const subject = 'Your FindSpot Verification Code';
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1c1917; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #fafaf9; border-radius: 16px; padding: 32px; border: 1px solid #e7e5e4;">
            <!-- Logo -->
            <div style="text-align: center; margin-bottom: 24px;">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style="margin: 0 auto;">
                <circle cx="24" cy="24" r="20" fill="#0d9488"/>
                <path d="M24 10c-7.7 0-14 6.3-14 14s6.3 14 14 14 14-6.3 14-14S31.7 10 24 10z" fill="white"/>
                <path d="M24 14v10M19 19h10" stroke="#0d9488" stroke-width="2.5" stroke-linecap="round"/>
              </svg>
            </div>

            <h1 style="color: #1c1917; font-size: 24px; font-weight: 700; margin: 0 0 16px; text-align: center;">
              Verify your email
            </h1>

            <p style="color: #57534e; margin: 0 0 24px; text-align: center; font-size: 16px;">
              Hi <strong>${username}</strong>, welcome to FindSpot!<br>
              Use the code below to verify your email address.
            </p>

            <!-- OTP Code -->
            <div style="background: #f0fdfa; border: 2px solid #0d9488; border-radius: 12px; padding: 24px; text-align: center; margin: 0 0 24px;">
              <div style="font-size: 36px; font-weight: 700; color: #0d9488; letter-spacing: 8px; font-family: monospace;">
                ${otpCode}
              </div>
              <p style="color: #57534e; font-size: 14px; margin: 12px 0 0;">
                This code expires in ${expiresIn} minutes
              </p>
            </div>

            <p style="color: #78716c; font-size: 14px; text-align: center; margin: 0;">
              If you didn't create an account, you can safely ignore this email.
            </p>

            <hr style="border: none; border-top: 1px solid #e7e5e4; margin: 24px 0;">

            <p style="color: #a8a29e; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} FindSpot. Discover local places.
            </p>
          </div>
        </body>
      </html>
    `;

    const text = `
      Welcome to FindSpot, ${username}!

      Your verification code is: ${otpCode}

      This code expires in ${expiresIn} minutes.

      If you didn't create an account, you can safely ignore this email.
    `;

    await this.sendMail({
      to: email,
      subject,
      html,
      text,
    });
  }

  /**
   * Generic send mail method
   */
  async sendMail(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }): Promise<void> {
    const emailConfig = this.config.get('app.email');

    await this.transporter.sendMail({
      from: emailConfig?.from || 'FindSpot <noreply@findspot.local>',
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  }
}