import { resourceCategories, resources } from '@/lib/registry';

export const dynamic = 'force-static';

export function GET() {
  return Response.json({
    count: resources.length,
    categories: resourceCategories,
    resources,
  });
}
