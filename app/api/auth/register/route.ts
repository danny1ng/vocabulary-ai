import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { badRequest, conflict, internalServerError } from "@/lib/api"

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json()

    if (!email || !password) {
      return badRequest("Email and password are required")
    }

    if (password.length < 6) {
      return badRequest("Password must be at least 6 characters")
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return conflict("A user with this email already exists")
    }

    const hashed = await bcrypt.hash(password, 10)
    await prisma.user.create({
      data: { name: name || null, email, password: hashed },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    return internalServerError(error, "auth/register")
  }
}
