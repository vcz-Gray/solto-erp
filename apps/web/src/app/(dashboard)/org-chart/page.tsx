'use client'

import { useT } from '@/i18n/use-t';
import { MOCK_ORG } from '@/lib/mock-data'

export default function OrgChartPage() {
  const t = useT('org_chart')

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'Org Chart')}</h1>

      <div className="space-y-8">
        {MOCK_ORG.departments.map((dept) => (
          <div key={dept.id} className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">{dept.location === 'KR' ? '🇰🇷' : '🇻🇳'}</span>
              <h2 className="text-lg font-semibold">{dept.name}</h2>
              <span className="text-sm text-muted-foreground">({dept.name_en})</span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {dept.children.map((team) => (
                <div key={team.id} className="card-elevated p-4">
                  <h3 className="font-semibold mb-3">{team.name}</h3>
                  {team.members.length > 0 ? (
                    <div className="space-y-2">
                      {team.members.map((member, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 rounded hover:bg-muted transition-colors">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-medium">
                            {member.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{member.name}</p>
                            <p className="text-xs text-muted-foreground">{member.role}</p>
                          </div>
                          <div className="flex-1" />
                          <a href={`mailto:${member.email}`} className="text-xs text-primary hover:underline">
                            📧
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">{t('no_members', 'No members yet')}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
