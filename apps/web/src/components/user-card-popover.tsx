'use client';

import { useEffect, useState } from 'react';
import { Popover, PopoverTrigger, PopoverContent, Badge } from '@solto/ui';
import { Mail, Phone } from 'lucide-react';
import { createClient } from '@solto/supabase/client';

interface UserInfo {
    full_name: string;
    email: string;
    role: string;
    department: string | null;
    phone: string | null;
}

interface UserCardPopoverProps {
    userId?: string;
    userName?: string;
    children: React.ReactNode;
}

export function UserCardPopover({ userId, userName, children }: UserCardPopoverProps) {
    const [user, setUser] = useState<UserInfo | null>(null);
    const [loading, setLoading] = useState(false);

    async function loadUser() {
        if (user || loading) return;
        if (!userId && !userName) return;
        setLoading(true);
        const supabase = createClient();
        let query = supabase
            .from('user_profiles')
            .select('full_name, email, role, department, phone');
        if (userId) query = query.eq('id', userId);
        else if (userName) query = query.eq('full_name', userName);
        const { data } = await query.single();
        if (data) setUser(data as unknown as UserInfo);
        setLoading(false);
    }

    return (
        <Popover>
            <PopoverTrigger asChild onClick={loadUser}>
                {children}
            </PopoverTrigger>
            <PopoverContent className="w-64 p-3">
                {loading ? (
                    <p className="text-xs text-muted-foreground">로딩 중...</p>
                ) : user ? (
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-semibold">
                                {user.full_name.charAt(0)}
                            </div>
                            <div>
                                <div className="font-medium text-sm">{user.full_name}</div>
                                <Badge variant="secondary" className="text-[10px]">
                                    {user.role}
                                </Badge>
                            </div>
                        </div>
                        {user.department && (
                            <div className="text-xs text-muted-foreground">{user.department}</div>
                        )}
                        <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-1.5">
                                <Mail className="size-3 text-muted-foreground" />
                                <a
                                    href={`mailto:${user.email}`}
                                    className="text-primary hover:underline"
                                >
                                    {user.email}
                                </a>
                            </div>
                            {user.phone && (
                                <div className="flex items-center gap-1.5">
                                    <Phone className="size-3 text-muted-foreground" />
                                    <a
                                        href={`tel:${user.phone}`}
                                        className="text-primary hover:underline"
                                    >
                                        {user.phone}
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground">사용자 정보를 찾을 수 없습니다</p>
                )}
            </PopoverContent>
        </Popover>
    );
}
