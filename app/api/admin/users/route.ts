import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { KARACHI_DISTRICTS } from "@/lib/types";

export async function GET(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const callerRole = String(token.role || "CITIZEN");
  const isSuperAdmin = callerRole === "SUPER_ADMIN" || callerRole === "ADMIN";
  const isManager = callerRole === "MANAGER";

  if (!isSuperAdmin && !isManager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!prisma) {
    return NextResponse.json(
      { error: "Database connection is not configured." },
      { status: 503 }
    );
  }

  const roleParam = req.nextUrl.searchParams.get("role");
  const districtParam = req.nextUrl.searchParams.get("district");

  const whereClause: {
    role?: { in: ("LOADER" | "DRIVER" | "MANAGER" | "CITIZEN" | "SUPER_ADMIN" | "ADMIN" | "VOLUNTEER" | "INVESTOR")[] };
    district?: string;
  } = {};

  if (!isSuperAdmin) {
    whereClause.role = { in: ["LOADER", "DRIVER"] };
  } else if (roleParam === "LOADER") {
    whereClause.role = { in: ["LOADER", "DRIVER"] };
  }

  if (districtParam && districtParam !== "ALL" && districtParam !== "All") {
    whereClause.district = districtParam;
  }

  const users = await prisma.user.findMany({
    where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      district: true,
      createdById: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users, callerRole });
}

export async function POST(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const callerRole = String(token.role || "CITIZEN");
    const callerId = String(token.uid || token.sub || "");
    const isSuperAdmin = callerRole === "SUPER_ADMIN" || callerRole === "ADMIN";
    const isManager = callerRole === "MANAGER";

    if (!isSuperAdmin && !isManager) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!prisma) {
      return NextResponse.json(
        { error: "Database connection is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "")
      .trim()
      .toLowerCase();
    const password = String(body?.password || "");
    const requestedRole = String(body?.role || (isManager ? "LOADER" : "MANAGER"));

    // Strict server-side role creation hierarchy:
    // - SUPER_ADMIN can create MANAGER or LOADER (never another SUPER_ADMIN)
    // - MANAGER can ONLY create LOADER
    let assignedRole: "MANAGER" | "LOADER";
    if (isSuperAdmin) {
      if (requestedRole === "MANAGER") {
        assignedRole = "MANAGER";
      } else if (requestedRole === "LOADER") {
        assignedRole = "LOADER";
      } else {
        return NextResponse.json(
          { error: "Super Admin can only create MANAGER or LOADER accounts." },
          { status: 400 }
        );
      }
    } else {
      if (requestedRole !== "LOADER") {
        return NextResponse.json(
          { error: "Managers can only create LOADER / Driver accounts." },
          { status: 403 }
        );
      }
      assignedRole = "LOADER";
    }

    // City-wide roles (SUPER_ADMIN, MANAGER) are never restricted to one district.
    const rawDistrict = String(body?.district || "South");
    const district =
      assignedRole === "MANAGER"
        ? "ALL"
        : KARACHI_DISTRICTS.includes(
              rawDistrict as (typeof KARACHI_DISTRICTS)[number]
            )
          ? rawDistrict
          : "South";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Please enter full name." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role: assignedRole,
        district,
        createdById: callerId || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        district: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    console.error("Admin user create error:", err);
    return NextResponse.json(
      { error: "Could not create staff account." },
      { status: 500 }
    );
  }
}
