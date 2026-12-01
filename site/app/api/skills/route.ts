import { stats, skills } from '@/lib/registry';

export const dynamic = 'force-static';

export function GET() {
  return Response.json({
    count: skills.length,
    featuredCount: stats.featured,
    skills,
  });
}
