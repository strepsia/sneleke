import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
        },
      },
    }
  )
  const { data: { user } } = await supabase.auth.getUser()
  const isPublic = request.nextUrl.pathname.startsWith('/login')
  if (!user && !isPublic) return NextResponse.redirect(new URL('/login', request.url))
  if (user && isPublic) return NextResponse.redirect(new URL('/', request.url))
  if (user && !isPublic) {
    const { data: perfil } = await supabase.from('perfiles').select('rol').eq('id', user.id).single()
    const path = request.nextUrl.pathname
    const rol = perfil?.rol
    if (path.startsWith('/rrhh') && rol !== 'rrhh') return NextResponse.redirect(new URL('/', request.url))
    if (path.startsWith('/jefe') && rol !== 'jefe_turno' && rol !== 'rrhh') return NextResponse.redirect(new URL('/', request.url))
    if (path.startsWith('/encargado') && rol !== 'encargado' && rol !== 'rrhh' && rol !== 'jefe_turno') return NextResponse.redirect(new URL('/', request.url))
    if (path === '/') {
      const dest: Record<string, string> = { rrhh: '/rrhh', jefe_turno: '/encargado', encargado: '/encargado', empleado: '/empleado' }
      return NextResponse.redirect(new URL(dest[rol || ''] || '/login', request.url))
    }
  }
  return supabaseResponse
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'] }
