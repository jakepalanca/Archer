import { NextRequest, NextResponse } from "next/server";
import connectMongoDB from "../../../config/mongodb";
import { User } from "../../../models/item";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");

  if (!username) {
    return NextResponse.json(
      { message: "username query param is required" },
      { status: 400 }
    );
  }

  await connectMongoDB();

  let user = await User.findOne({ username });

  // If user doesn't exist, create with default 100 tokens
  if (!user) {
    return NextResponse.json(
      { message: `User ${username} not found` },
      { status: 404 }
    );
  }

  // Default to 100 if missing/null
  if (user.token_balance == 0) {
    console.log(`User ${username} had null token_balance, setting to 100`);
    user.token_balance = 100;
    await user.save();
  }

  return NextResponse.json({
    token_balance: user.token_balance,
  });
}
