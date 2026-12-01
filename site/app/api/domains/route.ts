import { domains, skills } from '@/lib/registry';

export const dynamic = 'force-static';

export function GET() {
  return Response.json({
    count: domains.length,
    totalSkills: skills.length,
    domains,
  });
}
