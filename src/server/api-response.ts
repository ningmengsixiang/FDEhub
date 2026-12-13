export function apiSuccess(headers: Headers, data: unknown, status = 200) {
  return Response.json({ data }, { status, headers })
}

export function apiFailure(headers: Headers, status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers })
}
