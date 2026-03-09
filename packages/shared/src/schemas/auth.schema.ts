import { z } from 'zod';
import { USER_ROLES } from '../types/auth';

export const registerSchema = z.object({
    full_name: z.string().min(2, '이름은 2자 이상이어야 합니다').max(100),
    email: z.string().email('유효한 이메일을 입력하세요'),
    password: z
        .string()
        .min(8, '비밀번호는 8자 이상이어야 합니다')
        .regex(/[a-zA-Z]/, '영문자를 포함해야 합니다')
        .regex(/[0-9]/, '숫자를 포함해야 합니다'),
    requested_role: z.enum(USER_ROLES),
});

export const loginSchema = z.object({
    email: z.string().email('유효한 이메일을 입력하세요'),
    password: z.string().min(1, '비밀번호를 입력하세요'),
});

export type RegisterSchema = z.infer<typeof registerSchema>;
export type LoginSchema = z.infer<typeof loginSchema>;
