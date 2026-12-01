import { getSkillDetail } from '@/lib/registry';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) {
    return Response.json({ error: 'Missing id query parameter.' }, { status: 400 });
  }

  const detail = getSkillDetail(id);
  if (!detail) {
    return Response.json({ error: `No skill matches "${id}".` }, { status: 404 });
  }

  return Response.json(detail);
}
