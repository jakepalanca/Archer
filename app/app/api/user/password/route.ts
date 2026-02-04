import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectMongoDB from "../../../../config/mongodb";
import { User } from "../../../../models/item";
import { hash, compare } from "bcryptjs";

export async function PUT(request: NextRequest) {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

  if (!token || !token.name) {
    return NextResponse.json(
      { message: "Unauthorized: user not authenticated" },
      { status: 401 }
    );
  }

  const username = token.name as string;
  const { currentPassword, newPassword } = await request.json();

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { message: "currentPassword and newPassword are required" },
      { status: 400 }
    );
  }

  await connectMongoDB();

  const user = await User.findOne({ username });
  if (!user) {
    return NextResponse.json(
      { message: `User ${username} not found` },
      { status: 404 }
    );
  }

  // Verify current password
  const isMatch = await compare(currentPassword, user.password);
  if (!isMatch) {
    return NextResponse.json(
      { message: "Current password is incorrect" },
      { status: 401 }
    );
  }

  // Hash and set new password
  const hashedPassword = await hash(newPassword, 12);
  user.password = hashedPassword;
  await user.save();

  return NextResponse.json(
    { message: "Password updated successfully" },
    { status: 200 }
  );
}
